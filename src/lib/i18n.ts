export const SUPPORTED_LOCALES = ["en", "de"] as const

export type AppLocale = (typeof SUPPORTED_LOCALES)[number]

export const DEFAULT_LOCALE: AppLocale = "en"

export function isSupportedLocale(value: string): value is AppLocale {
    return SUPPORTED_LOCALES.includes(value as AppLocale)
}

function normalizeLocale(value?: string | null): AppLocale {
    if (!value) return DEFAULT_LOCALE
    return isSupportedLocale(value) ? value : DEFAULT_LOCALE
}

export function getLocaleFromPath(pathname: string): AppLocale {
    const [segment] = pathname.split("/").filter(Boolean)
    return normalizeLocale(segment ?? null)
}

// Stores an explicit language choice made through the language switcher.
export const LOCALE_COOKIE_NAME = "NEXT_LOCALE"
export const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365

export function getPathLocale(pathname: string): AppLocale | null {
    const [segment] = pathname.split("/").filter(Boolean)
    return segment && isSupportedLocale(segment) ? segment : null
}

/** Returns the best supported locale for an `Accept-Language` header, honouring quality values. */
export function matchAcceptLanguage(header?: string | null): AppLocale | null {
    if (!header) return null

    const ranges = header
        .split(",")
        .map((part, index) => {
            const [tag = "", ...params] = part.trim().split(";")
            const qParam = params.map((param) => param.trim()).find((param) => param.startsWith("q="))
            const quality = qParam ? Number.parseFloat(qParam.slice(2)) : 1
            return { tag: tag.trim().toLowerCase(), quality: Number.isFinite(quality) ? quality : 0, index }
        })
        .filter((range) => range.tag && range.quality > 0)
        .sort((a, b) => b.quality - a.quality || a.index - b.index)

    for (const { tag } of ranges) {
        if (tag === "*") return null
        const language = tag.split("-", 1)[0] ?? ""
        if (isSupportedLocale(language)) return language
    }

    return null
}

const GERMAN_SPEAKING_COUNTRIES = new Set(["DE", "AT", "CH", "LI", "LU"])

/** Maps an ISO 3166-1 alpha-2 country code (e.g. from a CDN geo header) to a locale. */
export function localeFromCountry(country?: string | null): AppLocale | null {
    if (!country) return null
    return GERMAN_SPEAKING_COUNTRIES.has(country.trim().toUpperCase()) ? "de" : null
}

interface LocaleDetectionInput {
    cookieLocale?: string | null
    acceptLanguage?: string | null
    country?: string | null
}

/** Explicit choice (cookie) wins, then browser languages, then visitor country, then the default locale. */
export function detectLocale({ cookieLocale, acceptLanguage, country }: LocaleDetectionInput): AppLocale {
    if (cookieLocale && isSupportedLocale(cookieLocale)) return cookieLocale
    return matchAcceptLanguage(acceptLanguage) ?? localeFromCountry(country) ?? DEFAULT_LOCALE
}

/** Rewrites the locale prefix of a localized pathname, e.g. `/en/pricing` → `/de/pricing`. */
export function switchLocalePath(pathname: string, locale: AppLocale): string {
    const currentLocale = getPathLocale(pathname)
    if (!currentLocale) return localizeHref(pathname || "/", locale)

    const rest = pathname.replace(/^\/+/, "").slice(currentLocale.length)
    return `/${locale}${rest}`
}

// Top-level paths that live outside the localized `[locale]` routes; src/proxy.ts leaves the same paths alone.
const UNLOCALIZED_ROOT_SEGMENTS = new Set(["_next", "admin", "api"])

export function localizeHref(href: string, locale: AppLocale): string {
    // Protocol-relative URLs ("//host/...") point to another origin.
    if (!href.startsWith("/") || href.startsWith("//")) return href

    const segment = href.slice(1).split(/[/?#]/, 1)[0]
    if (segment && (isSupportedLocale(segment) || UNLOCALIZED_ROOT_SEGMENTS.has(segment))) return href
    if (href === "/") return `/${locale}`

    return `/${locale}${href}`
}

/** BCP 47 locale for Intl formatters and NumberFlow. */
export function getIntlLocale(locale: string): "de-DE" | "en-US" {
    return locale === "de" ? "de-DE" : "en-US"
}
