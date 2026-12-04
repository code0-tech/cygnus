import { NextRequest, NextResponse } from "next/server"
import { detectLocale, getPathLocale, isSupportedLocale, LOCALE_COOKIE_NAME } from "@/lib/i18n"
import { canonicalizeLicensePathname, createLicenseDashboardEntryPath } from "@/lib/licenses/routes"
import { createContentSecurityPolicy, createPublicContentSecurityPolicy } from "@/lib/security/contentSecurityPolicy"
import { NONCE_SECTIONS as NONCE_SECTION_LIST } from "@/lib/security/securityHeaderRoutes"

// Geo headers set by common CDNs / reverse proxies; the first present one is used.
const COUNTRY_HEADERS = ["cf-ipcountry", "x-vercel-ip-country", "cloudfront-viewer-country", "x-country-code"] as const

function getRequestCountry(request: NextRequest): string | null {
    for (const header of COUNTRY_HEADERS) {
        const value = request.headers.get(header)
        if (value) return value
    }
    return null
}

// Routes that handle payments, Crater sessions or admin access keep the strict nonce-based CSP. Nonces only work with
// dynamic rendering, so every other page uses a static policy and can be served statically (ISR). That static policy
// comes from next.config.ts (src/lib/security/securityHeaderRoutes.ts); the proxy only sets it on its own redirects.
const NONCE_SECTIONS = new Set<string>(NONCE_SECTION_LIST)

function requiresNonce(pathname: string) {
    if (pathname === "/admin" || pathname.startsWith("/admin/")) return true
    const [first, second] = pathname.split("/").filter(Boolean)
    return Boolean(first && isSupportedLocale(first) && second && NONCE_SECTIONS.has(second))
}

function secureResponse(request: NextRequest, response?: NextResponse) {
    if (!requiresNonce(request.nextUrl.pathname)) {
        const publicResponse = response ?? NextResponse.next()
        publicResponse.headers.set("Content-Security-Policy", createPublicContentSecurityPolicy())
        return publicResponse
    }

    const nonce = btoa(crypto.randomUUID())
    const contentSecurityPolicy = createContentSecurityPolicy(nonce)
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set("x-nonce", nonce)
    requestHeaders.set("content-security-policy", contentSecurityPolicy)

    const securedResponse = response ?? NextResponse.next({ request: { headers: requestHeaders } })
    securedResponse.headers.set("Content-Security-Policy", contentSecurityPolicy)
    return securedResponse
}

export function proxy(request: NextRequest) {
    const { pathname: path } = request.nextUrl
    const canonicalPath = canonicalizeLicensePathname(path)

    if (canonicalPath !== path) {
        const url = request.nextUrl.clone()
        url.pathname = canonicalPath
        return secureResponse(request, NextResponse.redirect(url))
    }

    const licenseEntryPath = createLicenseDashboardEntryPath(request.nextUrl)
    if (licenseEntryPath) {
        const response = NextResponse.redirect(new URL(licenseEntryPath, request.nextUrl))
        // Entry links may contain credentials; subsequent navigation must not disclose them.
        response.headers.set("referrer-policy", "no-referrer")
        response.headers.set("cache-control", "no-store")
        return secureResponse(request, response)
    }

    if (path === "/admin" || path.startsWith("/admin/") || getPathLocale(path)) {
        return secureResponse(request)
    }

    const locale = detectLocale({
        cookieLocale: request.cookies.get(LOCALE_COOKIE_NAME)?.value,
        acceptLanguage: request.headers.get("accept-language"),
        country: getRequestCountry(request),
    })

    const url = request.nextUrl.clone()
    url.pathname = path === "/" ? `/${locale}` : `/${locale}${path}`

    const response = NextResponse.redirect(url)
    // The target depends on the visitor, so shared caches must not reuse this redirect.
    response.headers.set("cache-control", "private, no-store")
    response.headers.set("vary", "accept-language, cookie")
    return secureResponse(request, response)
}

/**
 * The proxy only runs where it has work to do:
 * - "/" and paths without a locale prefix (locale redirect); this includes /admin (nonce policy),
 * - the checkout and licenses sections (nonce policy, legacy license path and license entry redirects).
 * Every other locale page gets its static policy from next.config.ts and is served without the proxy.
 *
 * The matcher must be a static literal, so locales (SUPPORTED_LOCALES) and sections (NONCE_SECTIONS) are written out
 * here; tests/securityHeaders.test.ts fails if they drift apart.
 */
export const config = {
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico|(?:en|de)(?:/|$)|.*\\..*).*)", "/:locale(en|de)/:section(checkout|licenses)/:path*"],
}
