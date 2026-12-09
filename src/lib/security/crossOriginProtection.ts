import { resolveSiteUrl } from "@/lib/siteConfig"

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"])

function originOf(value: string) {
    try {
        return new URL(value).origin
    } catch {
        return null
    }
}

/**
 * Whether a state-changing request may have been sent by another origin, including sibling subdomains that
 * SameSite=Lax cookies still treat as same-site. Browsers send Sec-Fetch-Site or at least Origin on every
 * non-GET request, so a request carrying neither comes from a non-browser client and cannot ride on a
 * victim's cookies.
 */
export function isCrossOriginMutation(request: Request) {
    if (SAFE_METHODS.has(request.method.toUpperCase())) return false

    const fetchSite = request.headers.get("sec-fetch-site")
    // "none" marks a user-initiated navigation (address bar, bookmark), which no other site can trigger.
    if (fetchSite !== null) return fetchSite !== "same-origin" && fetchSite !== "none"

    const origin = request.headers.get("origin")
    if (origin === null) return false

    // The request URL can be the internal address behind a proxy, so the public site origin counts too.
    const allowedOrigins = new Set([resolveSiteUrl().origin, originOf(request.url)])
    return !allowedOrigins.has(originOf(origin))
}
