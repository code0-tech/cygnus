import assert from "node:assert/strict"
import test from "node:test"
import { NextRequest } from "next/server"
import { createContentSecurityPolicy, createPublicContentSecurityPolicy } from "../src/lib/security/contentSecurityPolicy"
import { staticSecurityHeaders } from "../src/lib/security/staticSecurityHeaders"
import { NONCE_SECTIONS, securityHeaderRoutes } from "../src/lib/security/securityHeaderRoutes"
import { SUPPORTED_LOCALES } from "../src/lib/i18n"
import { config, proxy } from "../src/proxy"
import { createRequire } from "node:module"
import { buildCustomRoute } from "next/dist/lib/build-custom-route"

// The same compilers Next.js uses for the proxy matcher and for next.config.ts header sources. getMiddlewareMatchers is
// exported at runtime but missing from Next's type declarations.
const { getMiddlewareMatchers } = createRequire(import.meta.url)("next/dist/build/analysis/get-page-static-info") as {
    getMiddlewareMatchers: (matcher: string[], nextConfig: object) => { regexp: string }[]
}

const proxyMatchers = getMiddlewareMatchers(config.matcher, {}).map((matcher) => new RegExp(matcher.regexp))
const proxyRuns = (path: string) => proxyMatchers.some((regexp) => regexp.test(path))

function headerRoutesFor(path: string, development = false) {
    return securityHeaderRoutes(development).filter((route) => new RegExp(buildCustomRoute("header", route).regex).test(path))
}

const configCsp = (path: string) =>
    headerRoutesFor(path).flatMap((route) => route.headers.filter((header) => header.key === "Content-Security-Policy").map((header) => header.value))

test("static security headers limit referrer data, disable MIME sniffing, enforce HTTPS and unused features", () => {
    assert.deepEqual(staticSecurityHeaders, [
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Strict-Transport-Security", value: "max-age=63072000" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), usb=(), midi=(), browsing-topics=()" },
    ])
})

test("Permissions-Policy keeps the features Stripe wallets and the playground rely on", () => {
    const policy = staticSecurityHeaders.find((header) => header.key === "Permissions-Policy")?.value ?? ""

    assert.doesNotMatch(policy, /payment|clipboard|fullscreen/)
})

test("production CSP permits Stripe Elements and only nonce-authorized inline scripts", () => {
    const policy = createContentSecurityPolicy("test-nonce", false)

    assert.match(policy, /default-src 'self'/)
    assert.match(policy, /script-src 'self' 'nonce-test-nonce' 'strict-dynamic' https:\/\/\*\.stripe\.com/)
    assert.match(policy, /frame-src[^;]*https:\/\/\*\.stripe\.com/)
    assert.match(policy, /connect-src[^;]*https:\/\/\*\.stripe\.com[^;]*https:\/\/\*\.stripe\.network[^;]*https:\/\/\*\.link\.com/)
    assert.match(policy, /object-src 'none'/)
    assert.match(policy, /upgrade-insecure-requests/)
    assert.doesNotMatch(policy, /script-src[^;]*\s\*($|\s|;)/)
    assert.doesNotMatch(policy, /script-src[^;]*unsafe-inline/)
    assert.doesNotMatch(policy, /unsafe-eval/)
})

test("only the nonce policy admits the Turnstile captcha of the guest checkout", () => {
    const strict = createContentSecurityPolicy("test-nonce", false)
    assert.match(strict, /script-src[^;]*https:\/\/challenges\.cloudflare\.com/)
    assert.match(strict, /frame-src[^;]*https:\/\/challenges\.cloudflare\.com/)
    assert.doesNotMatch(createPublicContentSecurityPolicy(false), /challenges\.cloudflare\.com/)
})

test("CSP lets the Google Analytics tag send its hits", () => {
    for (const policy of [createContentSecurityPolicy("test-nonce", false), createPublicContentSecurityPolicy(false)]) {
        const connectSources = policy.match(/connect-src ([^;]*)/)?.[1].split(" ") ?? []
        for (const host of ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://*.googletagmanager.com"]) {
            assert.ok(connectSources.includes(host), host)
        }
    }
})

test("development CSP permits Next.js hot reload without weakening production", () => {
    const policy = createContentSecurityPolicy("test-nonce", true)

    assert.match(policy, /connect-src 'self' ws: wss:/)
    assert.match(policy, /script-src[^;]*'unsafe-eval'/)
    assert.doesNotMatch(policy, /upgrade-insecure-requests/)
})

test("proxy generates a fresh nonce and sends the same policy to Next.js and the browser", () => {
    const firstResponse = proxy(new NextRequest("https://code0.example/de/checkout"))
    const secondResponse = proxy(new NextRequest("https://code0.example/de/checkout"))
    const firstPolicy = firstResponse.headers.get("content-security-policy") ?? ""
    const secondPolicy = secondResponse.headers.get("content-security-policy") ?? ""

    assert.match(firstPolicy, /'nonce-[A-Za-z0-9+/]+=*'/)
    assert.notEqual(firstPolicy, secondPolicy)
    assert.equal(firstResponse.headers.get("x-middleware-next"), "1")
    assert.equal(firstResponse.headers.get("x-middleware-request-content-security-policy"), firstPolicy)
    assert.match(firstResponse.headers.get("x-middleware-request-x-nonce") ?? "", /^[A-Za-z0-9+/]+=*$/)
})

test("proxy keeps locale redirects and secures Payload admin pages", () => {
    const redirectResponse = proxy(new NextRequest("https://code0.example/pricing"))
    const adminResponse = proxy(new NextRequest("https://code0.example/admin"))

    assert.equal(redirectResponse.headers.get("location"), "https://code0.example/en/pricing")
    assert.ok(redirectResponse.headers.has("content-security-policy"))
    assert.equal(adminResponse.headers.get("x-middleware-next"), "1")
    assert.ok(adminResponse.headers.has("content-security-policy"))
})

test("proxy redirects unprefixed paths to the visitor's preferred locale", () => {
    const redirect = (headers: Record<string, string>, path = "/pricing") => proxy(new NextRequest(`https://code0.example${path}`, { headers })).headers

    assert.equal(redirect({ "accept-language": "de-DE,de;q=0.9,en;q=0.8" }).get("location"), "https://code0.example/de/pricing")
    assert.equal(redirect({ "accept-language": "en-US,en;q=0.9" }).get("location"), "https://code0.example/en/pricing")
    assert.equal(redirect({ "accept-language": "fr-FR", "cf-ipcountry": "AT" }, "/about-us").get("location"), "https://code0.example/de/about-us")
    assert.equal(redirect({ "accept-language": "de-DE", cookie: "NEXT_LOCALE=en" }).get("location"), "https://code0.example/en/pricing")

    const headers = redirect({ "accept-language": "de" })
    assert.equal(headers.get("cache-control"), "private, no-store")
    assert.match(headers.get("vary") ?? "", /accept-language/)
})

test("the home page is served from the default locale without a redirect, whatever the browser language", () => {
    const variants: Record<string, string>[] = [{}, { "accept-language": "de-DE,de;q=0.9" }, { "cf-ipcountry": "AT" }, { cookie: "NEXT_LOCALE=en" }, { cookie: "NEXT_LOCALE=fr" }]
    for (const headers of variants) {
        const response = proxy(new NextRequest("https://code0.example/?utm_source=test", { headers }))

        assert.equal(response.status, 200, JSON.stringify(headers))
        assert.equal(response.headers.get("location"), null)
        assert.equal(response.headers.get("x-middleware-rewrite"), "https://code0.example/en?utm_source=test")
        assert.equal(response.headers.get("content-security-policy"), createPublicContentSecurityPolicy(false))
        assert.equal(response.headers.get("cache-control"), null)
    }
})

test("the home page redirects only visitors who chose another language with the switcher", () => {
    const response = proxy(new NextRequest("https://code0.example/?utm_source=test", { headers: { cookie: "NEXT_LOCALE=de", "accept-language": "en" } }))

    assert.equal(response.status, 307)
    assert.equal(response.headers.get("location"), "https://code0.example/de?utm_source=test")
    assert.equal(response.headers.get("cache-control"), "private, no-store")
    assert.equal(response.headers.get("vary"), "cookie")
    assert.equal(response.headers.get("x-middleware-rewrite"), null)
})

test("public locale pages skip the proxy and get the static policy from next.config.ts", () => {
    for (const path of ["/en", "/de", "/de/pricing", "/en/blog/some-post", "/en/checkout-faq", "/de/licenses-info", "/en/actions/github"]) {
        assert.equal(proxyRuns(path), false, path)
        assert.deepEqual(configCsp(path), [createPublicContentSecurityPolicy(false)], path)
    }
})

test("the proxy runs for locale redirects, admin, checkout and licenses, and next.config.ts adds no CSP there", () => {
    const proxied = ["/", "/pricing", "/blog/some-post", "/english", "/admin", "/admin/collections/pages", "/en/checkout", "/de/checkout/login", "/en/licenses", "/en/licenses/customer/35/license/9/edit", "/en/checkout.rsc"]

    for (const path of proxied) {
        assert.equal(proxyRuns(path), true, path)
        assert.deepEqual(configCsp(path), [], path)
    }
})

test("API routes, assets and files get neither proxy nor CSP, but keep the static security headers", () => {
    for (const path of ["/api/crater/licenses", "/_next/static/chunks/main.js", "/favicon.ico", "/sitemap.xml", "/server-sitemap.xml", "/robots.txt"]) {
        assert.equal(proxyRuns(path), false, path)
        assert.deepEqual(configCsp(path), [], path)
        assert.ok(headerRoutesFor(path).some((route) => route.headers === staticSecurityHeaders), path)
    }
})

test("the proxy matcher literal stays in sync with the supported locales and nonce sections", () => {
    const [unprefixed, sections] = config.matcher

    assert.ok(unprefixed.includes(`(?:${SUPPORTED_LOCALES.join("|")})(?:/|$)`), "locale exclusion in the first matcher")
    assert.equal(sections, `/:locale(${SUPPORTED_LOCALES.join("|")})/:section(${NONCE_SECTIONS.join("|")})/:path*`)
})

test("public pages served by next.config.ts use the development policy in development", () => {
    const [policy] = headerRoutesFor("/en", true).flatMap((route) => route.headers.filter((header) => header.key === "Content-Security-Policy"))

    assert.equal(policy?.value, createPublicContentSecurityPolicy(true))
})

test("public CSP allowlists script hosts instead of trusting script-inserted scripts", () => {
    const policy = createPublicContentSecurityPolicy(false)

    assert.match(policy, /script-src 'self' 'unsafe-inline' https:\/\/www\.googletagmanager\.com https:\/\/www\.youtube\.com https:\/\/\*\.stripe\.com/)
    // YouTube embeds in the video section: the iframe API script and both embed hosts react-player can use.
    assert.match(policy, /frame-src[^;]*https:\/\/www\.youtube\.com[^;]*https:\/\/www\.youtube-nocookie\.com/)
    assert.doesNotMatch(policy, /strict-dynamic|nonce-|unsafe-eval/)
    assert.match(policy, /object-src 'none'/)
    assert.match(policy, /frame-ancestors 'self'/)
    assert.match(policy, /upgrade-insecure-requests/)
})

test("checkout, licenses and admin keep the per-request nonce policy", () => {
    for (const path of ["/en/checkout", "/de/checkout/login", "/en/licenses/customer/35", "/admin/collections/pages"]) {
        const response = proxy(new NextRequest(`https://code0.example${path}`))
        assert.match(response.headers.get("content-security-policy") ?? "", /'nonce-[A-Za-z0-9+/]+=*' 'strict-dynamic'/, path)
        assert.ok(response.headers.get("x-middleware-request-x-nonce"), path)
    }

    // Only the exact section segment counts; similarly named marketing pages stay public.
    const lookalike = proxy(new NextRequest("https://code0.example/en/checkout-faq"))
    assert.doesNotMatch(lookalike.headers.get("content-security-policy") ?? "", /nonce-/)
})

test("proxy redirects legacy GraphQL license paths to short ids", () => {
    const response = proxy(new NextRequest("https://code0.example/en/licenses/customer/gid%3A%2F%2Fcrater%2FCustomer%2F35/license/gid%3A%2F%2Fcrater%2FSubscription%2F9/edit?tab=payment"))

    assert.equal(response.headers.get("location"), "https://code0.example/en/licenses/customer/35/license/9/edit?tab=payment")
    assert.ok(response.headers.has("content-security-policy"))
})

test("the license entry redirect prevents credentials from leaking through the referrer", () => {
    const response = proxy(new NextRequest("https://code0.example/en/licenses?subscriptionId=5&token=sculptor-token"))

    assert.equal(new URL(response.headers.get("location")!).pathname, "/api/crater/licenses/access")
    assert.equal(response.headers.get("cache-control"), "no-store")
    assert.equal(response.headers.get("referrer-policy"), "no-referrer")
})
