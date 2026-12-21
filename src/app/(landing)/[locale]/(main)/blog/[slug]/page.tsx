import { BlogPost } from "@/components/blog/BlogPost"
import { LandingContainer } from "@/components/ui/LandingContainer"
import { PageBlocks } from "@/components/ui/PageBlockRenderer"
import { getPageLocaleAndSlug, type LocaleSlugPageParams } from "@/lib/appRoute"
import { getBlogPostBySlug, getLandingPage } from "@/lib/cms"
import { createMetadata, resolveSiteUrl } from "@/lib/siteConfig"
import { getLocaleAlternates } from "@/lib/blogStructuredData"
import { type Media } from "@code0-tech/cygnus-cms/types"
import type { Metadata } from "next"
import { ViewTransition } from "react"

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
    const [blogDetailsPage, post] = await Promise.all([getLandingPage("blog-details", locale), getBlogPostBySlug(slug, locale)])

    return (
        // No Suspense/loading.tsx here on purpose: the page has to render in the same commit as the navigation, otherwise
        // the card thumbnail cannot morph into the cover image. The rest of the page is crossfaded.
        <ViewTransition enter="page-enter" exit="page-exit" default="none">
            <LandingContainer>
                <div className={"pt-32 w-full max-w-5xl mx-auto"}>
                    <BlogPost slug={slug} locale={locale} />

                    {blogDetailsPage?.layout?.length ? (
                        <>
                            <div className="h-32" aria-hidden="true" />
                            {/* The open post's cover already carries its image transition name. */}
                            <PageBlocks blocks={blogDetailsPage.layout} locale={locale} blogPostImageTransitionIds={post ? [post.id] : []} />
                        </>
                    ) : null}
                </div>
            </LandingContainer>
        </ViewTransition>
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
