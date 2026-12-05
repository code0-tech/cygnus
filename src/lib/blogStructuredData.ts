import { SUPPORTED_LOCALES, DEFAULT_LOCALE, type AppLocale } from "@/lib/i18n"

export interface BlogPostingInput {
    url: string
    locale: AppLocale
    title: string
    description?: string | null
    imageUrl?: string
    authorName?: string | null
    category?: string | null
    datePublished: string
    dateModified?: string | null
    siteUrl: URL
}

/** schema.org BlogPosting for a blog post page, so search engines can show it as an article rich result. */
export function createBlogPostingJsonLd(input: BlogPostingInput) {
    return {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: input.title,
        ...(input.description ? { description: input.description } : {}),
        ...(input.imageUrl ? { image: [input.imageUrl] } : {}),
        datePublished: input.datePublished,
        dateModified: input.dateModified ?? input.datePublished,
        ...(input.authorName ? { author: { "@type": "Person", name: input.authorName } } : {}),
        ...(input.category ? { articleSection: input.category } : {}),
        inLanguage: input.locale,
        mainEntityOfPage: { "@type": "WebPage", "@id": input.url },
        url: input.url,
        publisher: {
            "@type": "Organization",
            name: "CodeZero",
            url: input.siteUrl.origin,
            logo: { "@type": "ImageObject", url: new URL("/code0_text_logo_white.png", input.siteUrl).toString() },
        },
    }
}

/** Serializes JSON-LD for an inline script; escapes "<" so content can never close the script tag. */
export function serializeJsonLd(data: unknown): string {
    return JSON.stringify(data).replace(/</g, "\\u003c")
}

/** hreflang alternates for a path that exists in every locale, e.g. "/blog/my-post". */
export function getLocaleAlternates(pathWithoutLocale: string): Record<string, string> {
    const languages: Record<string, string> = {}
    for (const locale of SUPPORTED_LOCALES) languages[locale] = `/${locale}${pathWithoutLocale}`
    languages["x-default"] = `/${DEFAULT_LOCALE}${pathWithoutLocale}`
    return languages
}
