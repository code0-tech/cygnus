import { SUPPORTED_LOCALES } from "../i18n"
import { createPublicContentSecurityPolicy } from "./contentSecurityPolicy"
import { staticSecurityHeaders } from "./staticSecurityHeaders"

const LOCALE_PATTERN = SUPPORTED_LOCALES.join("|")

/**
 * Sections that need the per-request nonce policy. src/proxy.ts sets it there; its matcher lists the same sections.
 * Admin is not locale-prefixed and therefore never matches the public sources below.
 */
export const NONCE_SECTIONS = ["checkout", "licenses"] as const

/**
 * Locale-prefixed pages outside the nonce sections. They get the static public policy straight from next.config.ts
 * instead of from the proxy, so the proxy does not run for them at all. The sources must not overlap with the proxy
 * matcher, or a page would receive two Content-Security-Policy headers (browsers enforce both). A section is excluded
 * when followed by "/", "." (Next.js transport routes such as /en/checkout.rsc, which also reach the proxy) or the end.
 */
export const PUBLIC_CSP_SOURCES = [`/:locale(${LOCALE_PATTERN})`, `/:locale(${LOCALE_PATTERN})/:path((?!(?:${NONCE_SECTIONS.join("|")})(?:[/.]|$)).*)`]

/** Header rules for next.config.ts. */
export function securityHeaderRoutes(development = process.env.NODE_ENV === "development") {
    const publicPolicy = createPublicContentSecurityPolicy(development)

    return [
        {
            source: "/:path*",
            headers: staticSecurityHeaders,
        },
        ...PUBLIC_CSP_SOURCES.map((source) => ({
            source,
            headers: [{ key: "Content-Security-Policy", value: publicPolicy }],
        })),
    ]
}
