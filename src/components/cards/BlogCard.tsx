"use client"

import { BLOG_CARD_DESCRIPTION, BLOG_CARD_FOCUS, BlogCardFooter, BlogPostMedia, BlogReadingTime } from "@/components/blog/BlogCardParts"
import { PictorCard } from "@/components/ui/PictorCard"
import type { BlogPostItem } from "@/lib/cms"
import { CARD_HOVER_FRAME } from "@/lib/interactions"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { useWebHaptics } from "web-haptics/react"

export function BlogCard({ locale, post, readingTimeLabel }: { locale: string; post: BlogPostItem; readingTimeLabel: string }) {
    const { trigger } = useWebHaptics()

    return (
        <Link href={`/${locale}/blog/${post.slug}`} onClick={() => trigger("medium")} className={cn("group group/card block h-full rounded-2xl", BLOG_CARD_FOCUS)}>
            <PictorCard className={cn("h-full p-2!", CARD_HOVER_FRAME)}>
                <div className="relative z-10 flex h-full flex-col gap-4">
                    <BlogPostMedia post={post} sizes="(min-width: 1400px) 640px, (min-width: 768px) 50vw, 100vw" />

                    <div className="flex flex-1 flex-col gap-2 px-2 pb-2">
                        <BlogReadingTime post={post} label={readingTimeLabel} />
                        {/* Two reserved title lines keep descriptions and footers of neighbouring cards on the same height. */}
                        <h2 className="typo-small-card-title line-clamp-2 min-h-[calc(2*var(--text-xl--line-height)*var(--text-xl))] text-white transition-colors duration-(--dur-fast) group-hover:text-brand">
                            {post.title}
                        </h2>
                        {post.shortDescription ? <p className={cn(BLOG_CARD_DESCRIPTION, "line-clamp-3")}>{post.shortDescription}</p> : null}
                        <BlogCardFooter post={post} locale={locale} className="mt-auto pt-4" />
                    </div>
                </div>
            </PictorCard>
        </Link>
    )
}
