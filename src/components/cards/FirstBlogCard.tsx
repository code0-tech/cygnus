"use client"

import { Reveal } from "@/components/animations/Reveal"
import { BLOG_CARD_DESCRIPTION, BLOG_CARD_FOCUS, BlogCardFooter, BlogPostMedia, BlogReadingTime } from "@/components/blog/BlogCardParts"
import type { BlogPostSummary } from "@/lib/cms"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { useWebHaptics } from "web-haptics/react"

export function FirstBlogCard({ locale, post, readingTimeLabel }: { locale: string; post: BlogPostSummary; readingTimeLabel: string }) {
    const { trigger } = useWebHaptics()

    return (
        <Link href={`/${locale}/blog/${post.slug}`} onClick={() => trigger("medium")} className={cn("group group/card block rounded-2xl", BLOG_CARD_FOCUS)}>
            <div className="relative z-10 flex flex-col gap-8 lg:flex-row lg:items-center lg:gap-12">
                {/* Text cascades in, the image follows one step after the first line. Note: the image is likely the
                    page's LCP element, so its fade delays LCP until hydration. */}
                <div className="flex flex-col gap-4 px-1 lg:w-2/5">
                    <Reveal i={0}>
                        <BlogReadingTime post={post} label={readingTimeLabel} />
                    </Reveal>
                    <Reveal as="h2" i={1} className="typo-section-title text-balance text-white transition-colors duration-(--dur-fast) group-hover:text-brand">
                        {post.title}
                    </Reveal>
                    {post.shortDescription ? (
                        <Reveal as="p" i={2} className={cn(BLOG_CARD_DESCRIPTION, "text-balance")}>
                            {post.shortDescription}
                        </Reveal>
                    ) : null}
                    <Reveal i={3} className="pt-2">
                        <BlogCardFooter post={post} locale={locale} />
                    </Reveal>
                </div>

                <Reveal i={1} className="w-full shrink-0 lg:w-3/5">
                    <BlogPostMedia post={post} sizes="(min-width: 1400px) 780px, (min-width: 1024px) 60vw, 100vw" priority />
                </Reveal>
            </div>
        </Link>
    )
}
