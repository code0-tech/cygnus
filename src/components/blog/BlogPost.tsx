import { getBlogPostBySlug, getLandingPage } from "@/lib/cms"
import { formatLongDate, formatReadingTime } from "@/lib/formatters"
import { findPageBlock } from "@/lib/pageBlocks"
import { createBlogPostingJsonLd, serializeJsonLd } from "@/lib/blogStructuredData"
import { resolveSiteUrl } from "@/lib/siteConfig"
import { getBlogPostImageTransitionName } from "@/lib/blogTransitions"
import { getMediaUrl } from "@/lib/media"
import { customLexicalHTMLConverters } from "@/lib/richText/customHTMLConverters"
import type { AppLocale } from "@/lib/i18n"
import type { Blog, Media, TeamMember } from "@/payload-types"
import { IconArrowLeft, IconClock } from "@tabler/icons-react"
import { convertLexicalToHTMLAsync } from "@payloadcms/richtext-lexical/html-async"
import Image from "next/image"
import { notFound } from "next/navigation"
import { ViewTransition } from "react"
import { MarkdownContent } from "./MarkdownContent"
import { TableOfContents, type TocHeading } from "./TableOfContents"
import { LinkButton } from "../ui/LinkButton"
import { ImagePlaceholder } from "../ui/ImagePlaceholder"
import { PersonAvatar } from "../ui/PersonAvatar"
import { PlaygroundFrame } from "../ui/PlaygroundFrame"
import { PictorCard } from "@/components/ui/PictorCard"
import { StableBadge } from "@/components/ui/StableBadge"

interface BlogPostProps {
    slug: string
    locale: AppLocale
}

interface LexicalNode {
    type?: string
    tag?: string
    text?: string
    children?: LexicalNode[]
}

const slugify = (value: string) =>
    value
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")

const extractText = (node?: LexicalNode): string => {
    if (!node) return ""
    if (typeof node.text === "string") return node.text
    if (!Array.isArray(node.children)) return ""

    let text = ""
    for (const child of node.children) text += extractText(child)
    return text
}

const getTocHeadings = (content: Blog["content"]): TocHeading[] => {
    const rootChildren = (content as { root?: { children?: LexicalNode[] } })?.root?.children ?? []
    const counts = new Map<string, number>()

    const headings: TocHeading[] = []

    for (const node of rootChildren) {
        if (node.type !== "heading" || !/^h[1-6]$/.test(node.tag ?? "")) continue

        const text = extractText(node).trim()
        if (!text) continue

        const base = slugify(text) || "section"
        const count = counts.get(base) ?? 0
        counts.set(base, count + 1)
        const id = count === 0 ? base : `${base}-${count + 1}`
        const level = Number((node.tag ?? "h2").slice(1)) as 1 | 2 | 3 | 4 | 5 | 6
        headings.push({ id, text, level })
    }

    return headings
}

const injectHeadingIds = (html: string, headings: TocHeading[]): string => {
    let index = 0

    return html.replace(/<h([1-6])([^>]*)>/g, (match, level, attributes) => {
        const heading = headings[index]
        index += 1
        if (!heading) return match

        const nextAttributes = /\sclass=/.test(attributes)
            ? attributes.replace(/\sclass=(['"])(.*?)\1/, (_classMatch: string, quote: string, className: string) => ` class=${quote}${className} scroll-mt-32${quote}`)
            : `${attributes} class="scroll-mt-32"`

        if (/\sid=/.test(nextAttributes)) return `<h${level}${nextAttributes}>`
        return `<h${level}${nextAttributes} id="${heading.id}">`
    })
}

export async function BlogPost({ slug, locale }: BlogPostProps) {
    // The reading time label lives on the blog overview page's blog block, shared with the blog cards.
    const [post, blogPage] = await Promise.all([getBlogPostBySlug(slug, locale), getLandingPage("blog", locale)])
    if (!post) notFound()

    const heroImage = post.heroImage && typeof post.heroImage === "object" ? (post.heroImage as Media) : null
    const author = typeof post.author === "number" ? null : (post.author as TeamMember)
    const authorImage = author?.image && typeof author.image !== "number" ? author.image : undefined
    const heroImageUrl = getMediaUrl(heroImage?.url)
    const publishedDate = formatLongDate(new Date(post.createdAt), locale)
    const readingTimeLabel = findPageBlock(blogPage, "blog")?.readingTimeLabel
    const category = post.category && typeof post.category === "object" ? post.category.title : null

    const headings = getTocHeadings(post.content)
    const contentHtml = await convertLexicalToHTMLAsync({
        converters: customLexicalHTMLConverters,
        data: post.content,
        disableContainer: true,
    })
    const contentHtmlWithIds = injectHeadingIds(contentHtml, headings)

    const siteUrl = resolveSiteUrl()
    const jsonLd = createBlogPostingJsonLd({
        url: new URL(`/${locale}/blog/${post.slug}`, siteUrl).toString(),
        locale,
        title: post.title,
        description: post.meta?.description ?? post.shortDescription,
        imageUrl: heroImageUrl ? new URL(heroImageUrl, siteUrl).toString() : undefined,
        authorName: author?.name,
        category,
        datePublished: post.createdAt,
        dateModified: post.updatedAt,
        siteUrl,
    })

    return (
        <div className="space-y-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
            <div className="flex justify-start">
                <LinkButton href={`/${locale}/blog`} showArrow={false}>
                    <IconArrowLeft size={16} />
                    {locale === "de" ? "Zurück" : "Back"}
                </LinkButton>
            </div>

            <header className="flex flex-col items-start gap-4 text-left">
                <h1 className="typo-section-title text-balance">{post.title}</h1>
                {post.shortDescription ? <p className="typo-body text-balance text-secondary">{post.shortDescription}</p> : null}
                <div className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-secondary">
                        {author ? (
                            <span className="flex items-center gap-2">
                                <PersonAvatar name={author.name} image={authorImage} size={24} />
                                <span className="font-medium text-white">{author.name}</span>
                            </span>
                        ) : null}
                        {author ? <span aria-hidden>·</span> : null}
                        <time dateTime={post.createdAt}>{publishedDate}</time>
                        {readingTimeLabel ? (
                            <>
                                <span aria-hidden>·</span>
                                <span className="flex items-center gap-1.5">
                                    <IconClock size={14} aria-hidden />
                                    {formatReadingTime(post.readingTimeMinutes ?? 1, readingTimeLabel)}
                                </span>
                            </>
                        ) : null}
                    </div>
                    {category ? (
                        <StableBadge color="brand" border>
                            {category}
                        </StableBadge>
                    ) : null}
                </div>
            </header>

            <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
                <aside className="space-y-6">
                    <TableOfContents headings={headings} />
                </aside>
                {/* The hero media sits above the text in the content column, so the table of contents stays beside both. */}
                <div className="flex flex-col gap-12 lg:col-span-3">
                    <PictorCard className="p-3!">
                        {/* Same name as the card thumbnail on the overview, so the image morphs between both pages. */}
                        <ViewTransition name={getBlogPostImageTransitionName(post.id)} share="morph" default="none">
                            {post.heroMediaType === "playground" && post.heroPlaygroundUrl ? (
                                <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-white/2">
                                    <PlaygroundFrame url={post.heroPlaygroundUrl} title={`${post.title} playground`} />
                                </div>
                            ) : heroImageUrl ? (
                                <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-white/2">
                                    <Image src={heroImageUrl} alt={heroImage?.alt ?? post.title} fill priority sizes="(min-width: 1024px) 720px, 100vw" className="object-cover" />
                                </div>
                            ) : (
                                <ImagePlaceholder className="aspect-video w-full rounded-xl" />
                            )}
                        </ViewTransition>
                    </PictorCard>
                    <article>
                        <MarkdownContent content={contentHtmlWithIds} />
                    </article>
                </div>
            </div>
        </div>
    )
}
