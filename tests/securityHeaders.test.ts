import assert from "node:assert/strict"
import test from "node:test"
import { NextRequest } from "next/server"
import { createContentSecurityPolicy, createPublicContentSecurityPolicy } from "../src/lib/security/contentSecurityPolicy"
import { staticSecurityHeaders } from "../src/lib/security/staticSecurityHeaders"
import { proxy } from "../src/proxy"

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
    assert.equal(redirect({ "accept-language": "fr-FR", "cf-ipcountry": "AT" }, "/").get("location"), "https://code0.example/de")
    assert.equal(redirect({ "accept-language": "de-DE", cookie: "NEXT_LOCALE=en" }).get("location"), "https://code0.example/en/pricing")

    const headers = redirect({ "accept-language": "de" })
    assert.equal(headers.get("cache-control"), "private, no-store")
    assert.match(headers.get("vary") ?? "", /accept-language/)
})

test("public pages get a static policy without nonce so they can be served from the ISR cache", () => {
    const response = proxy(new NextRequest("https://code0.example/de/pricing", { headers: { "x-app-locale": "en" } }))
    const policy = response.headers.get("content-security-policy") ?? ""

    assert.equal(policy, createPublicContentSecurityPolicy(false))
    assert.equal(response.headers.get("x-middleware-request-x-nonce"), null)
    assert.equal(response.headers.get("x-middleware-request-content-security-policy"), null)
    assert.equal(response.headers.get("x-middleware-request-x-app-locale"), null)
})

test("public CSP allowlists script hosts instead of trusting script-inserted scripts", () => {
    const policy = createPublicContentSecurityPolicy(false)

    assert.match(policy, /script-src 'self' 'unsafe-inline' https:\/\/www\.googletagmanager\.com https:\/\/\*\.stripe\.com/)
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
