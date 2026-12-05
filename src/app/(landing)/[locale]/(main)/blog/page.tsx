import { BlogPageClient } from "@/components/blog/BlogPageClient"
import { LandingContainer } from "@/components/ui/LandingContainer"
import { createLandingMetadata, getPageLocale, type LocalePageParams } from "@/lib/appRoute"
import { BLOG_PAGE_SIZE, getBlogCategories, getBlogPosts, getLandingPage } from "@/lib/cms"
import { findPageBlock } from "@/lib/pageBlocks"
import { ViewTransition } from "react"

export const generateMetadata = createLandingMetadata("blog")

export default async function BlogPage({ params }: { params: LocalePageParams }) {
    const locale = await getPageLocale(params)

    const [posts, categories, blogPage] = await Promise.all([
        getBlogPosts(locale, { page: 1, limit: BLOG_PAGE_SIZE }),
        getBlogCategories(locale),
        getLandingPage("blog", locale),
    ])

    return (
        // Crossfades the overview while the card thumbnail morphs into the post's cover image (see BlogPostMedia).
        <ViewTransition enter="page-enter" exit="page-exit" default="none">
            <LandingContainer>
                <div className="h-32" aria-hidden="true" />
                <BlogPageClient
                    heading={blogPage?.title?.trim() ?? "Blog"}
                    initialPosts={posts.posts}
                    initialHasNextPage={posts.hasNextPage}
                    initialNextPage={posts.nextPage}
                    categories={categories}
                    content={findPageBlock(blogPage, "blog")}
                    locale={locale}
                />
                <div className="h-32" aria-hidden="true" />
            </LandingContainer>
        </ViewTransition>
    )
}
