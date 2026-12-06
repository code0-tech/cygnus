"use client"

import { BLOG_CARD_DESCRIPTION, BLOG_CARD_FOCUS, BlogCardFooter, BlogPostMedia, BlogReadingTime } from "@/components/blog/BlogCardParts"
import type { BlogPostItem } from "@/lib/cms"
import { CARD_HOVER_BORDER } from "@/lib/interactions"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { useWebHaptics } from "web-haptics/react"

export function FirstBlogCard({ locale, post, readingTimeLabel }: { locale: string; post: BlogPostItem; readingTimeLabel: string }) {
    const { trigger } = useWebHaptics()

    return (
        <Link href={`/${locale}/blog/${post.slug}`} onClick={() => trigger("medium")} className={cn("group group/card block rounded-2xl", BLOG_CARD_FOCUS)}>
            <div className="relative z-10 flex flex-col gap-8 lg:flex-row lg:items-center lg:gap-12">
                <div className="flex flex-col gap-4 px-1 lg:w-2/5">
                    <BlogReadingTime post={post} label={readingTimeLabel} />
                    <h2 className="typo-section-title text-balance text-white transition-colors duration-(--dur-fast) group-hover:text-brand">{post.title}</h2>
                    {post.shortDescription ? <p className={cn(BLOG_CARD_DESCRIPTION, "text-balance")}>{post.shortDescription}</p> : null}
                    <BlogCardFooter post={post} locale={locale} className="pt-2" />
                </div>

                <div className="w-full shrink-0 lg:w-3/5">
                    <BlogPostMedia post={post} sizes="(min-width: 1400px) 780px, (min-width: 1024px) 60vw, 100vw" priority className={CARD_HOVER_BORDER} />
                </div>
            </div>
        </Link>
    )
}
