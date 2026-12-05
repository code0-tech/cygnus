import { BlogPost } from "@/components/blog/BlogPost"
import { BlogSkeleton } from "@/components/blog/BlogSkeleton"
import { LandingContainer } from "@/components/ui/LandingContainer"
import { PageBlocks } from "@/components/ui/PageBlockRenderer"
import { getPageLocaleAndSlug, type LocaleSlugPageParams } from "@/lib/appRoute"
import { getBlogPostBySlug, getLandingPage } from "@/lib/cms"
import { createMetadata, resolveSiteUrl } from "@/lib/siteConfig"
import { getLocaleAlternates } from "@/lib/blogStructuredData"
import { type Media } from "@/payload-types"
import type { Metadata } from "next"
import { Suspense } from "react"

function getMediaUrl(value?: number | Media | null) {
    if (!value || typeof value === "number" || !value.url) {
        return undefined
    }

    return new URL(value.url, resolveSiteUrl()).toString()
}

// Render on first request and serve from the ISR cache afterwards (see the `[locale]` layout).
export function generateStaticParams() {
    return []
}

export default async function Page({ params }: { params: LocaleSlugPageParams }) {
    const { locale, slug } = await getPageLocaleAndSlug(params)
    const blogDetailsPage = await getLandingPage("blog-details", locale)

    return (
        <LandingContainer>
            <div className={"pt-32 w-full max-w-5xl mx-auto"}>
                <Suspense fallback={<BlogSkeleton />}>
                    <BlogPost slug={slug} locale={locale} />

                    {blogDetailsPage?.layout?.length ? (
                        <>
                            <div className="h-32" aria-hidden="true" />
                            <PageBlocks blocks={blogDetailsPage.layout} locale={locale} />
                        </>
                    ) : null}
                </Suspense>
            </div>
        </LandingContainer>
    )
}

export async function generateMetadata({ params }: { params: LocaleSlugPageParams }): Promise<Metadata> {
    const { locale, slug } = await params
    if (!slug?.trim()) return createMetadata()
    if (locale !== "de" && locale !== "en") return createMetadata()

    const post = await getBlogPostBySlug(slug, locale)
    if (!post) return createMetadata()

    const title = post.meta?.title ?? post.title
    const description = post.meta?.description ?? post.shortDescription ?? undefined
    const canonicalPath = `/${locale}/blog/${post.slug}`
    const canonicalUrl = new URL(canonicalPath, resolveSiteUrl()).toString()
    const openGraphImage = getMediaUrl(post.meta?.image ?? post.heroImage)
    const twitterImage = openGraphImage

    return createMetadata({
        title,
        description,
        alternates: {
            canonical: canonicalPath,
            // Slugs are shared across locales and content falls back to English, so every post exists in each locale.
            languages: getLocaleAlternates(`/blog/${post.slug}`),
        },
        openGraph: {
            title,
            description,
            url: canonicalUrl,
            type: "article",
            images: openGraphImage ? [openGraphImage] : undefined,
        },
        twitter: {
            title,
            description,
            images: twitterImage ? [twitterImage] : undefined,
        },
    })
}
