import { NextRequest, NextResponse } from "next/server"
import { detectLocale, getPathLocale, LOCALE_COOKIE_NAME } from "@/lib/i18n"
import { canonicalizeLicensePathname, createLicenseDashboardEntryPath } from "@/lib/licenses/routes"
import { createContentSecurityPolicy } from "@/lib/security/contentSecurityPolicy"

// Geo headers set by common CDNs / reverse proxies; the first present one is used.
const COUNTRY_HEADERS = ["cf-ipcountry", "x-vercel-ip-country", "cloudfront-viewer-country", "x-country-code"] as const

function getRequestCountry(request: NextRequest): string | null {
    for (const header of COUNTRY_HEADERS) {
        const value = request.headers.get(header)
        if (value) return value
    }
    return null
}

function secureResponse(request: NextRequest, response?: NextResponse) {
    const nonce = btoa(crypto.randomUUID())
    const contentSecurityPolicy = createContentSecurityPolicy(nonce)
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set("x-nonce", nonce)
    requestHeaders.set("content-security-policy", contentSecurityPolicy)
    // Lets the root layout render the matching `<html lang>`; never trust a client-supplied value.
    requestHeaders.delete("x-app-locale")
    const pathLocale = getPathLocale(request.nextUrl.pathname)
    if (pathLocale) requestHeaders.set("x-app-locale", pathLocale)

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

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
}
