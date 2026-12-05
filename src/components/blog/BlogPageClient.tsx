"use client"

import { BlogCard } from "@/components/cards/BlogCard"
import { FirstBlogCard } from "@/components/cards/FirstBlogCard"
import { CategoryNav } from "@/components/ui/CategoryNav"
import type { BlogCategoryItem, BlogLayoutBlock, BlogPostItem } from "@/lib/cms"
import { Alert, Button } from "@code0-tech/pictor"
import { useState, useTransition } from "react"
import { PictorCard } from "@/components/ui/PictorCard"

interface BlogPageClientProps {
    heading: string
    initialPosts: BlogPostItem[]
    initialHasNextPage: boolean
    initialNextPage: number | null
    categories: BlogCategoryItem[]
    content: BlogLayoutBlock | null
    locale: string
}

const ALL_CATEGORIES = "__all__"

interface BlogFeed {
    posts: BlogPostItem[]
    hasNextPage: boolean
    nextPage: number | null
}

interface BlogPostsResponse {
    posts?: BlogPostItem[]
    hasNextPage?: boolean
    nextPage?: number | null
}

function BlogCardSkeleton() {
    return (
        <PictorCard aria-hidden="true" className="h-full animate-pulse p-2!">
            <div className="relative z-10 flex h-full flex-row items-stretch gap-4 md:flex-col">
                <div className="aspect-video w-40 shrink-0 rounded-xl bg-primary/40 md:w-full" />
                <div className="min-w-0 flex-1 px-1 pb-1 md:flex md:flex-col md:justify-between">
                    <div>
                        <div className="h-6 w-full rounded-full bg-white/10" />
                        <div className="mt-2 h-6 w-4/5 rounded-full bg-white/10" />
                        <div className="mt-4 h-4 w-full rounded-full bg-white/10" />
                        <div className="mt-2 h-4 w-5/6 rounded-full bg-white/10" />
                    </div>
                    <div className="mb-2 mt-4 h-4 w-3/4 rounded-full bg-white/10" />
                </div>
            </div>
        </PictorCard>
    )
}

export function BlogPageClient({
    heading,
    initialPosts,
    initialHasNextPage,
    initialNextPage,
    categories = [],
    content,
    locale,
}: BlogPageClientProps) {
    // One feed per category, so switching back to an already loaded category is instant and keeps its loaded pages.
    const [feeds, setFeeds] = useState<Record<string, BlogFeed>>({
        [ALL_CATEGORIES]: { posts: initialPosts, hasNextPage: initialHasNextPage, nextPage: initialNextPage },
    })
    const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORIES)
    const [error, setError] = useState<string | null>(null)
    const [isPending, startTransition] = useTransition()
    const [loadingCategory, setLoadingCategory] = useState<string | null>(null)

    const feed = feeds[selectedCategory]
    const posts = feed?.posts ?? []
    const isInitialLoad = !feed
    const isLoading = isPending && loadingCategory === selectedCategory
    const [firstPost, ...remainingPosts] = posts

    const allCategoriesLabel = content?.allCategoriesLabel ?? ""
    const categoryOptions = [{ value: ALL_CATEGORIES, label: allCategoriesLabel }, ...categories.map((category) => ({ value: category.slug, label: category.title }))]

    const loadPage = (category: string, page: number) => {
        setLoadingCategory(category)
        startTransition(async () => {
            setError(null)

            const params = new URLSearchParams({ locale, page: String(page) })
            if (category !== ALL_CATEGORIES) params.set("category", category)

            const response = await fetch(`/api/payload_blog?${params.toString()}`)

            if (!response.ok) {
                setError(locale === "de" ? "Blogbeiträge konnten nicht geladen werden." : "Failed to load blog posts.")
                return
            }

            const data = (await response.json()) as BlogPostsResponse

            setFeeds((current) => ({
                ...current,
                [category]: {
                    posts: page === 1 ? (data.posts ?? []) : [...(current[category]?.posts ?? []), ...(data.posts ?? [])],
                    hasNextPage: Boolean(data.hasNextPage),
                    nextPage: data.nextPage ?? null,
                },
            }))
        })
    }

    const handleSelectCategory = (category: string) => {
        setSelectedCategory(category)
        setError(null)
        if (!feeds[category]) loadPage(category, 1)
    }

    const handleLoadMore = () => {
        if (!feed?.nextPage || isLoading) return
        loadPage(selectedCategory, feed.nextPage)
    }

    return (
        <div className="flex flex-col gap-8">
            <h1 aria-hidden className="hidden">
                {heading}
            </h1>
            {categories.length > 0 && <CategoryNav label={allCategoriesLabel} options={categoryOptions} selected={selectedCategory} onSelect={handleSelectCategory} />}
            {isInitialLoad && isLoading && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <BlogCardSkeleton key={`initial-blog-${index}`} />
                    ))}
                </div>
            )}
            {!isInitialLoad && posts.length === 0 && <p className="text-tertiary">{content?.noPostsLabel}</p>}
            {firstPost && (
                <>
                    <FirstBlogCard post={firstPost} locale={locale} />
                    <div aria-hidden className="h-16" />
                </>
            )}
            {(remainingPosts.length > 0 || (isLoading && !isInitialLoad)) && (
                <>
                    <div className="flex items-center gap-4">
                        <h2 className="typo-body text-secondary">{content?.viewOtherBlogsLabel}</h2>
                        <div className="flex-1 h-px bg-white/10" />
                    </div>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                        {remainingPosts.map((post) => (
                            <BlogCard key={post.id} post={post} locale={locale} />
                        ))}
                        {isLoading && !isInitialLoad && Array.from({ length: 3 }).map((_, index) => <BlogCardSkeleton key={`loading-blog-${index}`} />)}
                    </div>
                </>
            )}
            {feed?.hasNextPage && (
                <div className="flex justify-center">
                    <Button type="button" variant="normal" onClick={handleLoadMore} disabled={isLoading} className="min-w-40">
                        {isLoading ? content?.loadingLabel : content?.loadMoreLabel}
                    </Button>
                </div>
            )}
            {error && <Alert color="error">{error}</Alert>}
        </div>
    )
}
