// Hosts the consent-gated Google Analytics 4 tag sends its hits to (fetch/sendBeacon), as listed in Google's CSP guide.
const GOOGLE_ANALYTICS_CONNECT_SOURCES = "https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com"

// Cloudflare Turnstile, the captcha of the guest checkout: its script loads from and renders its widget frame on this host.
const CAPTCHA_SOURCES = "https://challenges.cloudflare.com"

function createPolicy(scriptSources: string, development: boolean, extraSources = "") {
    return [
        "default-src 'self'",
        "base-uri 'self'",
        `connect-src 'self'${development ? " ws: wss:" : ""} https://*.stripe.com https://*.stripe.network https://*.link.com ${GOOGLE_ANALYTICS_CONNECT_SOURCES}`,
        "font-src 'self' data: https:",
        "form-action 'self'",
        "frame-ancestors 'self'",
        `frame-src 'self' https://*.stripe.com https://*.link.com https://playground.codezero.build https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com${extraSources && ` ${extraSources}`}`,
        "img-src 'self' blob: data: https:",
        "manifest-src 'self'",
        "media-src 'self' blob: https:",
        "object-src 'none'",
        `script-src 'self' ${scriptSources}${development ? " 'unsafe-eval'" : ""} https://*.stripe.com${extraSources && ` ${extraSources}`}`,
        "style-src 'self' 'unsafe-inline'",
        "worker-src 'self' blob:",
        ...(development ? [] : ["upgrade-insecure-requests"]),
    ].join("; ")
}

/**
 * Strict, per-request policy for routes handling payments, sessions or admin access. Forces dynamic rendering. The
 * captcha host is listed here only, since the guest form lives in the checkout section. 'strict-dynamic' already
 * trusts the script the nonce-authorized bundle inserts; the host entry covers browsers without 'strict-dynamic'.
 */
export function createContentSecurityPolicy(nonce: string, development = process.env.NODE_ENV === "development") {
    return createPolicy(`'nonce-${nonce}' 'strict-dynamic'`, development, CAPTCHA_SOURCES)
}

/**
 * Policy for public marketing pages. These are statically rendered (ISR), so no per-request nonce can be injected and
 * Next.js' inline RSC payload scripts need 'unsafe-inline'. Script hosts are allowlisted explicitly instead of via
 * 'strict-dynamic': Stripe for the pricing pages, Google Tag Manager for the consent-gated analytics, and YouTube for
 * the video section (react-player loads https://www.youtube.com/iframe_api, which loads its widget script from the
 * same host).
 */
export function createPublicContentSecurityPolicy(development = process.env.NODE_ENV === "development") {
    return createPolicy("'unsafe-inline' https://www.googletagmanager.com https://www.youtube.com", development)
}
