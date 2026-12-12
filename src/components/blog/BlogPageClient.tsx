"use client"

import { Reveal } from "@/components/animations/Reveal"
import { BlogCard } from "@/components/cards/BlogCard"
import { FirstBlogCard } from "@/components/cards/FirstBlogCard"
import type { BlogCategoryItem, BlogLayoutBlock, BlogPostSummary } from "@/lib/cms"
import { Alert, Button, SegmentedControl, SegmentedControlItem } from "@code0-tech/pictor"
import { useCategoryParam } from "@/hooks/useCategoryParam"
import { useEffect, useState, useTransition } from "react"
import { PictorCard } from "@/components/ui/PictorCard"

interface BlogPageClientProps {
    heading: string
    initialPosts: BlogPostSummary[]
    initialHasNextPage: boolean
    initialNextPage: number | null
    categories: BlogCategoryItem[]
    content: BlogLayoutBlock | null
    locale: string
}

const ALL_CATEGORIES = "__all__"
// Cards reveal row by row: the grid has up to three columns, so each card in a row follows the previous one by one stagger step.
const GRID_COLUMNS = 3

interface BlogFeed {
    posts: BlogPostSummary[]
    hasNextPage: boolean
    nextPage: number | null
}

interface BlogPostsResponse {
    posts?: BlogPostSummary[]
    hasNextPage?: boolean
    nextPage?: number | null
}

function BlogCardSkeleton() {
    return (
        <PictorCard aria-hidden="true" className="h-full animate-pulse p-2!">
            <div className="relative z-10 flex h-full flex-col gap-4">
                <div className="aspect-video w-full rounded-xl bg-primary/40" />
                <div className="flex flex-1 flex-col gap-2 px-2 pb-2">
                    <div className="h-4 w-24 rounded-full bg-white/10" />
                    <div className="h-6 w-full rounded-full bg-white/10" />
                    <div className="h-6 w-4/5 rounded-full bg-white/10" />
                    <div className="mt-2 h-4 w-full rounded-full bg-white/10" />
                    <div className="h-4 w-5/6 rounded-full bg-white/10" />
                    <div className="mt-auto flex flex-col gap-3 pt-4">
                        <div className="h-4 w-1/2 rounded-full bg-white/10" />
                        <div className="h-7 w-20 rounded-full bg-white/10" />
                    </div>
                </div>
            </div>
        </PictorCard>
    )
}

export function BlogPageClient({ heading, initialPosts, initialHasNextPage, initialNextPage, categories = [], content, locale }: BlogPageClientProps) {
    // One feed per category, so switching back to an already loaded category is instant and keeps its loaded pages.
    const [feeds, setFeeds] = useState<Record<string, BlogFeed>>({
        [ALL_CATEGORIES]: { posts: initialPosts, hasNextPage: initialHasNextPage, nextPage: initialNextPage },
    })
    const [categoryParam, setCategoryParam] = useCategoryParam(categories.map((category) => category.slug))
    const selectedCategory = categoryParam ?? ALL_CATEGORIES
    const [error, setError] = useState<string | null>(null)
    const [isPending, startTransition] = useTransition()
    const [loadingCategory, setLoadingCategory] = useState<string | null>(null)

    // The featured post is always the newest (or pinned) post overall; categories only filter the grid below it.
    const featuredPost = feeds[ALL_CATEGORIES]?.posts[0]
    const feed = feeds[selectedCategory]
    const gridPosts = (feed?.posts ?? []).filter((post) => post.id !== featuredPost?.id)
    const isLoading = isPending && loadingCategory === selectedCategory

    const allCategoriesLabel = content?.allCategoriesLabel ?? ""
    const readingTimeLabel = content?.readingTimeLabel ?? ""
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

    // Loads the first page of a category on selection and when it is restored from the URL.
    useEffect(() => {
        if (!feeds[selectedCategory]) loadPage(selectedCategory, 1)
        // Only a category change should trigger this; feeds/loadPage change on every load.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedCategory])

    const handleSelectCategory = (category: string) => {
        setCategoryParam(category === ALL_CATEGORIES ? null : category)
        setError(null)
    }

    const handleLoadMore = () => {
        if (!feed?.nextPage || isLoading) return
        loadPage(selectedCategory, feed.nextPage)
    }

    return (
        <div className="flex flex-col gap-16">
            <h1 aria-hidden className="hidden">
                {heading}
            </h1>
            {!featuredPost && <p className="text-tertiary">{content?.noPostsLabel}</p>}
            {featuredPost && (
                <>
                    <FirstBlogCard post={featuredPost} locale={locale} readingTimeLabel={readingTimeLabel} />
                    <section className="flex flex-col gap-8">
                        <Reveal className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                            <h2 className="typo-title shrink-0">{content?.recentPostsLabel}</h2>
                            {categories.length > 0 && (
                                <div className="-mx-4 min-w-0 overflow-x-auto px-4 scrollbar-none md:mx-0 md:px-0">
                                    <SegmentedControl
                                        type="single"
                                        color="secondary"
                                        aria-label={allCategoriesLabel}
                                        value={selectedCategory}
                                        onValueChange={(value) => {
                                            // Clicking the selected item emits an empty value; keep the current category then.
                                            if (value) handleSelectCategory(value)
                                        }}
                                    >
                                        {categoryOptions.map((option) => (
                                            <SegmentedControlItem key={option.value} value={option.value} className="shrink-0 px-4! py-2! text-sm! whitespace-nowrap capitalize">
                                                {option.label}
                                            </SegmentedControlItem>
                                        ))}
                                    </SegmentedControl>
                                </div>
                            )}
                        </Reveal>
                        {feed && !isLoading && gridPosts.length === 0 ? (
                            <p className="text-tertiary">{content?.noPostsLabel}</p>
                        ) : (
                            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">
                                {gridPosts.map((post, index) => (
                                    <Reveal key={post.id} i={index % GRID_COLUMNS} className="h-full">
                                        <BlogCard post={post} locale={locale} readingTimeLabel={readingTimeLabel} />
                                    </Reveal>
                                ))}
                                {isLoading && Array.from({ length: GRID_COLUMNS }).map((_, index) => <BlogCardSkeleton key={`loading-blog-${index}`} />)}
                            </div>
                        )}
                        {feed?.hasNextPage && (
                            <div className="flex justify-center">
                                <Button type="button" variant="normal" onClick={handleLoadMore} disabled={isLoading} className="min-w-40">
                                    {isLoading ? content?.loadingLabel : content?.loadMoreLabel}
                                </Button>
                            </div>
                        )}
                        {error && <Alert color="error">{error}</Alert>}
                    </section>
                </>
            )}
        </div>
    )
}
