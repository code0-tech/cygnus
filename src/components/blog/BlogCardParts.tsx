"use client"

import { PlaygroundThumbnail } from "@/components/blog/PlaygroundThumbnail"
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder"
import { StableBadge } from "@/components/ui/StableBadge"
import type { BlogPostItem } from "@/lib/cms"
import { formatLongDate, formatReadingTime } from "@/lib/formatters"
import { getBlogPostImageTransitionName } from "@/lib/blogTransitions"
import { getMediaUrl } from "@/lib/media"
import { cn } from "@/lib/utils"
import type { Media } from "@/payload-types"
import { IconClock } from "@tabler/icons-react"
import Image from "next/image"
import { ViewTransition } from "react"

/** Shared building blocks of the blog grid card and the featured card, so both show their meta in the same places. */

export const BLOG_CARD_DESCRIPTION = "typo-body text-white/80"
export const BLOG_CARD_FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/60"

export function BlogReadingTime({ post, label }: { post: BlogPostItem; label: string }) {
    return (
        <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-secondary uppercase">
            <IconClock size={14} aria-hidden />
            {formatReadingTime(post.readingTimeMinutes ?? 1, label)}
        </p>
    )
}

export function BlogCardFooter({ post, locale, className }: { post: BlogPostItem; locale: string; className?: string }) {
    const author = typeof post.author === "object" ? post.author.name : null
    const category = post.category && typeof post.category === "object" ? post.category.title : null
    const meta = [author, formatLongDate(new Date(post.createdAt), locale)].filter(Boolean).join(" · ")

    return (
        <div className={cn("flex flex-col gap-3", className)}>
            <p className="text-sm text-secondary">{meta}</p>
            {/* The badge row always keeps its height, so footers line up whether or not a post has a category. */}
            <div className="flex h-7 items-center">
                {category ? (
                    <StableBadge color="brand" border>
                        {category}
                    </StableBadge>
                ) : null}
            </div>
        </div>
    )
}

export function BlogPostMedia({ post, sizes, priority, className }: { post: BlogPostItem; sizes: string; priority?: boolean; className?: string }) {
    const heroImage = post.heroImage as Media | null | undefined
    const heroImageUrl = getMediaUrl(heroImage?.url)

    return (
        // Morphs into the cover image of the detail page; default="none" keeps it out of unrelated transitions.
        <ViewTransition name={getBlogPostImageTransitionName(post.id)} share="morph" default="none">
            <div className={cn("relative aspect-video w-full overflow-hidden rounded-xl bg-primary/40", className)}>
                {post.heroMediaType === "playground" && post.heroPlaygroundUrl ? (
                    <PlaygroundThumbnail title={post.title} url={post.heroPlaygroundUrl} className="h-full w-full" />
                ) : heroImageUrl ? (
                    <Image
                        src={heroImageUrl}
                        alt={heroImage?.alt ?? post.title}
                        fill
                        sizes={sizes}
                        priority={priority}
                        className="object-cover transition-transform duration-(--dur-fast) ease-out-expo group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                    />
                ) : (
                    <ImagePlaceholder iconSize={24} className="h-full w-full" />
                )}
            </div>
        </ViewTransition>
    )
}
