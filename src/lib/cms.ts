import "server-only"

import type { ExtractedFlowType, ExtractedFunctionDefinition } from "@/lib/actionExtraction"
import { DEFAULT_LOCALE, type AppLocale } from "@/lib/i18n"
import type { NavigationData } from "@/lib/navigation"
import type { SubscriptionSelectionDefaults } from "@/lib/subscription/types"
import { getPayloadClient } from "@/lib/payloadClient"
import { getReadingTimeMinutes } from "@/lib/readingTime"
import { cacheCmsQuery, globalDependencies, withCollectionRelations, type CmsDependencies } from "@/lib/cmsCache"
import { getActionIconSvg } from "@/lib/icons/actionIcons"
import type { Action, Blog, BlogCategory, Checkout, Config, CookieBanner, Footer, Job, Media, Navigation, Page, SubscriptionConfig, TeamMember } from "@/payload-types"
import { cache } from "react"

const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build" || process.env.npm_lifecycle_event === "build"
const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim())

type PageLayoutBlock = NonNullable<Page["layout"]>[number]

export type HeroLayoutBlock = Extract<PageLayoutBlock, { blockType: "hero" }>
export type OffsetCardsLayoutBlock = Extract<PageLayoutBlock, { blockType: "offsetCards" }>
export type InstallLayoutBlock = Extract<PageLayoutBlock, { blockType: "install" }>
export type SwipeCardsLayoutBlock = Extract<PageLayoutBlock, { blockType: "swipeCards" }>
export type BrandLayoutBlock = Extract<PageLayoutBlock, { blockType: "brand" }>
export type CtaLayoutBlock = Extract<PageLayoutBlock, { blockType: "cta" }>
export type CTAImageLayoutBlock = Extract<PageLayoutBlock, { blockType: "ctaImage" }>
export type FaqLayoutBlock = Extract<PageLayoutBlock, { blockType: "faq" }>
export type CardRowLayoutBlock = Extract<PageLayoutBlock, { blockType: "cardRow" }>
export type JobsLayoutBlock = Extract<PageLayoutBlock, { blockType: "jobs" }>
export type ContactLayoutBlock = Extract<PageLayoutBlock, { blockType: "contact" }>
export type BlogLayoutBlock = Extract<PageLayoutBlock, { blockType: "blog" }>
export type BlogCtaLayoutBlock = Extract<PageLayoutBlock, { blockType: "blogCta" }>
export type BlogPreviewLayoutBlock = Extract<PageLayoutBlock, { blockType: "blogPreview" }>
export type BorderLayoutBlock = Extract<PageLayoutBlock, { blockType: "border" }>
export type RoadmapLayoutBlock = Extract<PageLayoutBlock, { blockType: "roadmap" }>
export type ScrollCardsLayoutBlock = Extract<PageLayoutBlock, { blockType: "scrollCards" }>
export type StandaloneCardLayoutBlock = Extract<PageLayoutBlock, { blockType: "standaloneCard" }>
export type VideoLayoutBlock = Extract<PageLayoutBlock, { blockType: "video" }>
export type WideHeroLayoutBlock = Extract<PageLayoutBlock, { blockType: "widehero" }>
export type ListFeatureLayoutBlock = Extract<PageLayoutBlock, { blockType: "listFeature" }>
export type StatsLayoutBlock = Extract<PageLayoutBlock, { blockType: "stats" }>
export type FlowExampleLayoutBlock = Extract<PageLayoutBlock, { blockType: "flowExample" }>
export type PricingLayoutBlock = Extract<PageLayoutBlock, { blockType: "pricing" }>
export type SmallPricingLayoutBlock = Extract<PageLayoutBlock, { blockType: "smallPricing" }>
export type CompareApplicationLayoutBlock = Extract<PageLayoutBlock, { blockType: "compareApplication" }>
export type UseCaseLayoutBlock = Extract<PageLayoutBlock, { blockType: "useCase" }>
export type ActionPreviewLayoutBlock = Extract<PageLayoutBlock, { blockType: "actionPreview" }>

/** What an action card in a list renders: no description, module media, references or definitions. */
export type ActionCardItem = Pick<Action, "id" | "slug" | "title" | "tags"> & {
    icon?: string
    /** Server-rendered SVG markup for `icon`, so clients never load icon libraries. */
    iconSvg?: string
    brandColor1?: string
}
/** What the action preview tiles and the hub around an action hero render. */
export type ActionPreviewItem = Pick<Action, "id" | "slug" | "title" | "createdAt"> & {
    description?: string
    icon?: string
    iconSvg?: string
    brandColor1?: string
    brandColor2?: string
}
export type ActionTag = NonNullable<Action["tags"]>[number]
export type ActionSortOrder = "newest" | "oldest"
export interface PaginatedActionsResult {
    actions: ActionCardItem[]
    hasNextPage: boolean
    nextPage: number | null
    totalDocs: number
}
export type ActionDetailItem = Pick<Action, "id" | "slug" | "title"> & {
    description?: string
    icon?: string
    iconSvg?: string
    brandColor1?: string
    brandColor2?: string
    functions: ExtractedFunctionDefinition[]
    events: ExtractedFlowType[]
    references: ActionCardItem[]
}

export type JobItem = Pick<Job, "id" | "title" | "slug" | "category" | "type" | "location" | "description" | "order">
type JobDetailItem = Pick<Job, "id" | "title" | "slug" | "category" | "type" | "location" | "description" | "order" | "content">
export type TeamMemberItem = Pick<TeamMember, "id" | "name" | "image" | "shortDescription" | "about" | "role" | "joinedAt">
export type BlogCategoryItem = Pick<BlogCategory, "id" | "title" | "slug">
type BlogMediaSummary = Pick<Media, "id" | "url" | "alt">
type BlogAuthorSummary = Pick<TeamMember, "id" | "name">
/** A blog post as lists, cards and previews render it: without the article content, SEO meta or full relations. */
export type BlogPostSummary = Pick<Blog, "id" | "title" | "slug" | "createdAt" | "shortDescription" | "isPinned" | "heroMediaType" | "heroPlaygroundUrl"> & {
    heroImage?: (number | null) | BlogMediaSummary
    author: number | BlogAuthorSummary
    category?: (number | null) | BlogCategoryItem
    readingTimeMinutes?: number | null
}
/** A blog post with everything its detail page needs. */
export type BlogPostItem = Pick<Blog, "id" | "title" | "slug" | "content" | "createdAt" | "updatedAt" | "shortDescription" | "isPinned" | "heroMediaType" | "heroPlaygroundUrl"> & {
    heroImage?: (number | null) | Media
    meta?: Blog["meta"]
    author: number | Pick<TeamMember, "name" | "image" | "role">
    category?: (number | null) | BlogCategoryItem
    readingTimeMinutes: number
}

const blogPostSummarySelect = {
    title: true,
    slug: true,
    isPinned: true,
    shortDescription: true,
    createdAt: true,
    heroImage: true,
    heroMediaType: true,
    heroPlaygroundUrl: true,
    author: true,
    category: true,
    readingTimeMinutes: true,
} as const

/** Relations of a blog summary only carry what the cards render; the media URL is derived from its filename. */
const blogPostSummaryPopulate = {
    media: { url: true, filename: true, alt: true },
    "team-members": { name: true },
    "blog-categories": { title: true, slug: true },
} as const

/** Page size shared by the initial server render and "load more", so pages line up without gaps. */
export const BLOG_PAGE_SIZE = 11

interface PaginatedBlogPostsResult {
    posts: BlogPostSummary[]
    hasNextPage: boolean
    nextPage: number | null
    totalDocs: number
}

function sortBlogPosts(posts: BlogPostSummary[]): BlogPostSummary[] {
    return posts.toSorted((left, right) => {
        const pinOrder = Number(Boolean(right.isPinned)) - Number(Boolean(left.isPinned))
        if (pinOrder !== 0) return pinOrder
        return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
    })
}

export type SubscriptionConfigData = SubscriptionConfig

export interface SubscriptionConfiguratorBlockData {
    pageIntro: {
        heading: string
        description: string
    }
    selectionDefaults?: SubscriptionSelectionDefaults | null
}

export type SubscriptionConfiguratorContent = SubscriptionConfigData & SubscriptionConfiguratorBlockData

// The CMS content types come straight from the generated Payload types (run `npm run generate` after changing a global).
type GlobalSlug = keyof Config["globals"]
type GlobalContent<S extends GlobalSlug> = Omit<Config["globals"][S], "id" | "updatedAt" | "createdAt">

export type CheckoutData = Checkout
export type ErrorsContent = GlobalContent<"errors">
export type LicenseToastsContent = GlobalContent<"license-toasts">
type LicenseDialogsContent = GlobalContent<"license-dialogs">
export type LicenseContent = GlobalContent<"licenses"> & LicenseDialogsContent

function isMissingPayloadTablesError(error: unknown): boolean {
    if (!error || typeof error !== "object") {
        return false
    }

    const pgCode = "code" in error ? error.code : undefined
    const message = "message" in error && typeof error.message === "string" ? error.message.toLowerCase() : ""
    const cause = "cause" in error ? error.cause : undefined

    return (
        pgCode === "42P01" ||
        pgCode === "3F000" ||
        (message.includes("relation") && message.includes("does not exist")) ||
        (message.includes("schema") && message.includes("does not exist")) ||
        isMissingPayloadTablesError(cause)
    )
}

async function withCmsFallback<T>(operation: string, fallback: T, run: () => Promise<T>): Promise<T> {
    if (isBuildPhase && !hasDatabaseUrl) {
        return fallback
    }

    try {
        return await run()
    } catch (error) {
        if (isBuildPhase && isMissingPayloadTablesError(error)) {
            console.warn(`[cms] ${operation} skipped during build because the Payload schema is unavailable.`)
            return fallback
        }

        throw error
    }
}

type CmsFindArgs = {
    collection: string
    locale: AppLocale
    fallbackLocale?: AppLocale
} & Record<string, unknown>

type CmsGlobalArgs = {
    slug: string
    locale: AppLocale
    fallbackLocale?: AppLocale
} & Record<string, unknown>

async function cmsFind<T>(args: CmsFindArgs): Promise<T[]> {
    const payload = await getPayloadClient()
    const result = await payload.find(args as never)
    return (result.docs as T[]) ?? []
}

async function cmsFindGlobal<T>(operation: string, fallback: T | null, args: CmsGlobalArgs): Promise<T | null> {
    return withCmsFallback(operation, fallback, async () => {
        const payload = await getPayloadClient()
        return (await payload.findGlobal(args as never)) as T
    })
}

async function cmsFindOne<T>(operation: string, fallback: T | null, args: CmsFindArgs): Promise<T | null> {
    return withCmsFallback(operation, fallback, async () => {
        const docs = await cmsFind<T>(args)
        return docs[0] ?? fallback
    })
}

async function cmsFindMany<T>(operation: string, fallback: T[], args: CmsFindArgs): Promise<T[]> {
    return withCmsFallback(operation, fallback, async () => {
        return cmsFind<T>(args)
    })
}

async function cmsFindSlugs(operation: string, locale: AppLocale, collection: string): Promise<string[]> {
    const docs = await cmsFindMany<{ slug: string }>(operation, [], {
        collection,
        locale,
        fallbackLocale: DEFAULT_LOCALE,
        pagination: false,
        limit: 1000,
        depth: 1,
        select: { slug: true },
    })
    const slugs: string[] = []

    for (const doc of docs) {
        if (doc.slug.length > 0) slugs.push(doc.slug)
    }

    return slugs
}

/**
 * Blocks only reference blog posts (blog preview) and actions (action preview) to render a teaser or pick tiles,
 * so neither the article content nor the action definitions are loaded with a page.
 */
const landingPagePopulate = {
    blog: blogPostSummarySelect,
    "team-members": blogPostSummaryPopulate["team-members"],
    "blog-categories": blogPostSummaryPopulate["blog-categories"],
    actions: { slug: true },
} as const

/** Pages embed media, blog post teasers (with author, category and hero image) and action tiles. */
const PAGE_DEPENDENCIES: CmsDependencies = { collections: withCollectionRelations("pages") }
/** Posts embed their hero image, author (with portrait), category and uploads inside the article. */
const BLOG_POST_DEPENDENCIES: CmsDependencies = { collections: withCollectionRelations("blog") }

const getLandingPageCached = cache(
    cacheCmsQuery("getLandingPage", PAGE_DEPENDENCIES, async (cachedSlug: string, cachedLocale: AppLocale): Promise<Page | null> => {
        return cmsFindOne(`getLandingPage(${cachedSlug}, ${cachedLocale})`, null, {
            collection: "pages",
            locale: cachedLocale,
            fallbackLocale: DEFAULT_LOCALE,
            where: { slug: { equals: cachedSlug } },
            limit: 1,
            depth: 2,
            pagination: false,
            populate: landingPagePopulate,
        })
    })
)

const getCustomLandingPageCached = cache(
    cacheCmsQuery("getCustomLandingPage", PAGE_DEPENDENCIES, async (customSlug: string, locale: AppLocale): Promise<Page | null> => {
        return cmsFindOne(`getCustomLandingPage(${customSlug}, ${locale})`, null, {
            collection: "pages",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            where: {
                and: [{ customPage: { equals: true } }, { customSlug: { equals: customSlug } }],
            },
            limit: 1,
            depth: 2,
            pagination: false,
            populate: landingPagePopulate,
        })
    })
)

const getCustomLandingPageSlugsCached = cache(
    cacheCmsQuery("getCustomLandingPageSlugs", { collections: ["pages"] }, async (locale: AppLocale): Promise<string[]> => {
        const pages = await cmsFindMany<Pick<Page, "customSlug">>(`getCustomLandingPageSlugs(${locale})`, [], {
            collection: "pages",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            where: { customPage: { equals: true } },
            pagination: false,
            limit: 1000,
            depth: 0,
            select: { customSlug: true },
        })

        return pages.flatMap((page) => (page.customSlug ? [page.customSlug] : []))
    })
)

const getNavigationCached = cache(
    cacheCmsQuery("getNavigation", globalDependencies("navigation"), async (locale: AppLocale): Promise<NavigationData | null> => {
        return cmsFindGlobal<Navigation>(`getNavigation(${locale})`, null, {
            slug: "navigation",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            depth: 2,
        })
    })
)

const getFooterCached = cache(
    cacheCmsQuery("getFooter", globalDependencies("footer"), async (locale: AppLocale): Promise<Footer | null> => {
        return cmsFindGlobal(`getFooter(${locale})`, null, {
            slug: "footer",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            depth: 1,
        })
    })
)

const getCookieBannerCached = cache(
    cacheCmsQuery("getCookieBanner", globalDependencies("cookie-banner"), async (locale: AppLocale): Promise<CookieBanner | null> => {
        return cmsFindGlobal(`getCookieBanner(${locale})`, null, {
            slug: "cookie-banner",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            depth: 0,
        })
    })
)

const getJobsCached = cache(
    cacheCmsQuery("getJobs", { collections: ["jobs"] }, async (locale: AppLocale): Promise<JobItem[]> => {
        return cmsFindMany(`getJobs(${locale})`, [], {
            collection: "jobs",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            sort: "order",
            pagination: false,
            depth: 0,
            select: {
                title: true,
                slug: true,
                category: true,
                type: true,
                location: true,
                description: true,
                order: true,
            },
        })
    })
)

const actionCardSelect = {
    slug: true,
    title: true,
    tags: true,
    icon: true,
    brandColor1: true,
} as const

const actionPreviewSelect = {
    slug: true,
    title: true,
    description: true,
    icon: true,
    brandColor1: true,
    brandColor2: true,
    createdAt: true,
} as const

type ActionCardRow = Pick<Action, "id" | keyof typeof actionCardSelect>
type ActionPreviewRow = Pick<Action, "id" | keyof typeof actionPreviewSelect>

/** Empty values are left out instead of being sent as null. */
function optional(value: string | null | undefined): string | undefined {
    return value || undefined
}

async function toActionCardItem(action: ActionCardRow): Promise<ActionCardItem> {
    return {
        id: action.id,
        slug: action.slug,
        title: action.title,
        tags: action.tags,
        icon: optional(action.icon),
        iconSvg: await getActionIconSvg(action.icon),
        brandColor1: optional(action.brandColor1),
    }
}

async function toActionPreviewItem(action: ActionPreviewRow): Promise<ActionPreviewItem> {
    return {
        id: action.id,
        slug: action.slug,
        title: action.title,
        createdAt: action.createdAt,
        description: optional(action.description),
        icon: optional(action.icon),
        iconSvg: await getActionIconSvg(action.icon),
        brandColor1: optional(action.brandColor1),
        brandColor2: optional(action.brandColor2),
    }
}

const getActionsCached = cache(
    cacheCmsQuery("getActions", { collections: ["actions"] }, async (locale: AppLocale): Promise<ActionPreviewItem[]> => {
        const actions = await cmsFindMany<ActionPreviewRow>(`getActions(${locale})`, [], {
            collection: "actions",
            locale,
            sort: ["title", "id"],
            pagination: false,
            depth: 0,
            select: actionPreviewSelect,
        })

        return Promise.all(actions.map(toActionPreviewItem))
    })
)

async function queryActionPage(locale: AppLocale, page: number, limit: number, tag: ActionTag | null, sortOrder: ActionSortOrder, search = ""): Promise<PaginatedActionsResult> {
    return withCmsFallback(`getPaginatedActions(${locale}, ${page}, ${limit})`, { actions: [], hasNextPage: false, nextPage: null, totalDocs: 0 }, async () => {
        const payload = await getPayloadClient()
        const result = await payload.find({
            collection: "actions",
            locale,
            sort: sortOrder === "newest" ? ["-createdAt", "-id"] : ["createdAt", "id"],
            page,
            limit,
            depth: 0,
            where: {
                ...(tag ? { tags: { contains: tag } } : {}),
                ...(search ? { searchText: { contains: search.replace(/[\\%_]/g, "\\$&") } } : {}),
            },
            select: actionCardSelect,
        })

        return {
            actions: await Promise.all(result.docs.map(toActionCardItem)),
            hasNextPage: result.hasNextPage,
            nextPage: result.nextPage ?? null,
            totalDocs: result.totalDocs,
        }
    })
}

const getPaginatedActionsPage = cacheCmsQuery("getPaginatedActionsPage", { collections: ["actions"] }, queryActionPage)

const getPaginatedActionsCached = cache((locale: AppLocale, page: number, limit: number, search: string, tag: ActionTag | null, sortOrder: ActionSortOrder) => {
    const normalizedSearch = search.trim()
    return normalizedSearch
        ? queryActionPage(locale, page, limit, tag, sortOrder, normalizedSearch)
        : getPaginatedActionsPage(locale, page, limit, tag, sortOrder)
})

const getJobBySlugCached = cache(
    cacheCmsQuery("getJobBySlug", { collections: ["jobs"] }, async (slug: string, locale: AppLocale): Promise<JobDetailItem | null> => {
        return cmsFindOne(`getJobBySlug(${slug}, ${locale})`, null, {
            collection: "jobs",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            where: { slug: { equals: slug } },
            limit: 1,
            pagination: false,
            depth: 0,
        })
    })
)

const getActionBySlugCached = cache(async (slug: string, locale: AppLocale): Promise<ActionDetailItem | null> => {
    const action = await cmsFindOne<Action>(`getActionBySlug(${locale})`, null, {
        collection: "actions",
        locale,
        where: { slug: { equals: slug } },
        limit: 1,
        depth: 1,
        pagination: false,
        select: { slug: true, title: true, description: true, icon: true, brandColor1: true, brandColor2: true, functions: true, events: true, references: true },
        populate: { actions: actionCardSelect },
    })

    if (!action) return null

    const { references, functions, events } = action
    return {
        id: action.id,
        slug: action.slug,
        title: action.title,
        description: optional(action.description),
        icon: optional(action.icon),
        iconSvg: await getActionIconSvg(action.icon),
        brandColor1: optional(action.brandColor1),
        brandColor2: optional(action.brandColor2),
        references: await Promise.all((references ?? []).flatMap((reference) => (typeof reference === "number" ? [] : [toActionCardItem(reference)]))),
        functions: Array.isArray(functions) ? (functions as unknown as ExtractedFunctionDefinition[]) : [],
        events: Array.isArray(events) ? (events as unknown as ExtractedFlowType[]) : [],
    }
})

const getTeamMembersCached = cache(
    cacheCmsQuery("getTeamMembers", { collections: withCollectionRelations("team-members") }, async (locale: AppLocale): Promise<TeamMemberItem[]> => {
        return cmsFindMany(`getTeamMembers(${locale})`, [], {
            collection: "team-members",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            pagination: false,
            sort: "name",
            depth: 1,
            select: {
                name: true,
                image: true,
                shortDescription: true,
                about: true,
                role: true,
                joinedAt: true,
            },
        })
    })
)

const getJobSlugsCached = cache(
    cacheCmsQuery("getJobSlugs", { collections: ["jobs"] }, async (locale: AppLocale): Promise<string[]> => {
        return cmsFindSlugs(`getJobSlugs(${locale})`, locale, "jobs")
    })
)

const getActionSlugsCached = cache(
    cacheCmsQuery("getActionSlugs", { collections: ["actions"] }, async (): Promise<string[]> => {
        const actions = await cmsFindMany<Pick<Action, "slug">>("getActionSlugs", [], {
            collection: "actions",
            locale: DEFAULT_LOCALE,
            pagination: false,
            depth: 0,
            select: { slug: true },
        })
        return actions.map(({ slug }) => slug)
    })
)

const getBlogPostBySlugCached = cache(
    cacheCmsQuery("getBlogPostBySlug", BLOG_POST_DEPENDENCIES, async (slug: string, locale: AppLocale): Promise<BlogPostItem | null> => {
        const post = await cmsFindOne<Omit<BlogPostItem, "readingTimeMinutes"> & { readingTimeMinutes?: number | null }>(`getBlogPostBySlug(${slug}, ${locale})`, null, {
            collection: "blog",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            depth: 2,
            where: { slug: { equals: slug } },
            limit: 1,
            pagination: false,
        })

        // Posts saved before the reading time was stored fall back to calculating it from the content that is loaded anyway.
        return post ? { ...post, readingTimeMinutes: post.readingTimeMinutes ?? getReadingTimeMinutes(post.content) } : null
    })
)

/**
 * Posts without a stored reading time (not yet backfilled) get it calculated from their content; only those posts'
 * content is loaded.
 */
async function withMissingReadingTimes(posts: BlogPostSummary[], locale: AppLocale): Promise<BlogPostSummary[]> {
    const missingIds = posts.flatMap((post) => (post.readingTimeMinutes == null ? [post.id] : []))
    if (missingIds.length === 0) return posts

    const payload = await getPayloadClient()
    const { docs } = await payload.find({
        collection: "blog",
        locale,
        fallbackLocale: DEFAULT_LOCALE,
        depth: 0,
        pagination: false,
        where: { id: { in: missingIds } },
        select: { content: true },
    })
    const minutesById = new Map(docs.map((doc) => [doc.id, getReadingTimeMinutes(doc.content)]))

    return posts.map((post) => (post.readingTimeMinutes == null ? { ...post, readingTimeMinutes: minutesById.get(post.id) ?? null } : post))
}

const getBlogPostSummaryBySlugCached = cache(
    cacheCmsQuery("getBlogPostSummaryBySlug", BLOG_POST_DEPENDENCIES, async (slug: string, locale: AppLocale): Promise<BlogPostSummary | null> => {
        const post = await cmsFindOne<BlogPostSummary>(`getBlogPostSummaryBySlug(${slug}, ${locale})`, null, {
            collection: "blog",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            depth: 1,
            where: { slug: { equals: slug } },
            limit: 1,
            pagination: false,
            select: blogPostSummarySelect,
            populate: blogPostSummaryPopulate,
        })

        return post ? ((await withMissingReadingTimes([post], locale))[0] ?? post) : null
    })
)

const getBlogPostsCached = cache(
    cacheCmsQuery("getBlogPosts", BLOG_POST_DEPENDENCIES, async (locale: AppLocale, page: number, limit: number, category: string | null): Promise<PaginatedBlogPostsResult> => {
        return withCmsFallback(
            `getBlogPosts(${locale}, ${page}, ${limit}, ${category ?? "all"})`,
            {
                posts: [],
                hasNextPage: false,
                nextPage: null,
                totalDocs: 0,
            },
            async () => {
                const payload = await getPayloadClient()
                const result = await payload.find({
                    collection: "blog",
                    locale,
                    fallbackLocale: DEFAULT_LOCALE,
                    depth: 1,
                    sort: "-isPinned,-createdAt",
                    ...(category ? { where: { "category.slug": { equals: category } } } : {}),
                    page,
                    limit,
                    pagination: true,
                    select: blogPostSummarySelect,
                    populate: blogPostSummaryPopulate,
                })

                return {
                    posts: sortBlogPosts(await withMissingReadingTimes((result.docs as BlogPostSummary[]) ?? [], locale)),
                    hasNextPage: result.hasNextPage,
                    nextPage: result.nextPage ?? null,
                    totalDocs: result.totalDocs,
                }
            }
        )
    })
)

const getBlogCategoriesCached = cache(
    cacheCmsQuery("getBlogCategories", { collections: ["blog-categories"] }, async (locale: AppLocale): Promise<BlogCategoryItem[]> => {
        return cmsFindMany<BlogCategoryItem>(`getBlogCategories(${locale})`, [], {
            collection: "blog-categories",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            sort: ["order", "createdAt"],
            pagination: false,
            limit: 100,
            depth: 0,
            select: { title: true, slug: true },
        })
    })
)

const getBlogSlugsCached = cache(
    cacheCmsQuery("getBlogSlugs", { collections: ["blog"] }, async (locale: AppLocale): Promise<string[]> => {
        return cmsFindSlugs(`getBlogSlugs(${locale})`, locale, "blog")
    })
)

const GLOBAL_DEPTH: Partial<Record<GlobalSlug, number>> = { subscriptionConfig: 1 }

type GlobalQuery = (locale: AppLocale) => Promise<Config["globals"][GlobalSlug] | null>
const globalQueries = new Map<GlobalSlug, GlobalQuery>()

/** One cached query per global: cache tags are fixed per query, and each global must only be invalidated by its own edits. */
function getGlobalQuery(slug: GlobalSlug): GlobalQuery {
    let query = globalQueries.get(slug)
    if (!query) {
        const depth = GLOBAL_DEPTH[slug] ?? 0
        // At depth 0 relations stay IDs, so related collections cannot change the result.
        const dependencies: CmsDependencies = depth > 0 ? globalDependencies(slug) : { globals: [slug] }
        query = cacheCmsQuery(`getGlobal(${slug})`, dependencies, async (locale: AppLocale) => {
            return cmsFindGlobal<Config["globals"][GlobalSlug]>(`getGlobal(${slug}, ${locale})`, null, {
                slug,
                locale,
                fallbackLocale: DEFAULT_LOCALE,
                depth,
            })
        })
        globalQueries.set(slug, query)
    }
    return query
}

const getGlobalCached = cache((slug: GlobalSlug, locale: AppLocale) => getGlobalQuery(slug)(locale))

const getLicenseContentCached = cache(async (locale: AppLocale): Promise<LicenseContent | null> => {
    const [licenses, dialogs] = await Promise.all([getGlobal("licenses", locale), getGlobal("license-dialogs", locale)])
    if (!licenses || !dialogs) return null

    const { editor, subscriptionPreview, billing, cancel, upgrade } = dialogs
    return { ...licenses, editor, subscriptionPreview, billing, cancel, upgrade }
})

export async function getLandingPage(slug = "main", locale: AppLocale = DEFAULT_LOCALE): Promise<Page | null> {
    return getLandingPageCached(slug, locale)
}

export async function getCustomLandingPage(customSlug: string, locale: AppLocale = DEFAULT_LOCALE): Promise<Page | null> {
    return getCustomLandingPageCached(customSlug, locale)
}

export async function getCustomLandingPageSlugs(locale: AppLocale = DEFAULT_LOCALE): Promise<string[]> {
    return getCustomLandingPageSlugsCached(locale)
}

export async function getNavigation(locale: AppLocale = DEFAULT_LOCALE) {
    return getNavigationCached(locale)
}

export async function getFooter(locale: AppLocale = DEFAULT_LOCALE) {
    return getFooterCached(locale)
}

export async function getCookieBanner(locale: AppLocale = DEFAULT_LOCALE) {
    return getCookieBannerCached(locale)
}

export async function getJobs(locale: AppLocale = DEFAULT_LOCALE): Promise<JobItem[]> {
    return getJobsCached(locale)
}

export async function getActions(locale: AppLocale = DEFAULT_LOCALE): Promise<ActionPreviewItem[]> {
    return getActionsCached(locale)
}

export async function getPaginatedActions(
    locale: AppLocale = DEFAULT_LOCALE,
    options?: { page?: number; limit?: number; search?: string; tag?: ActionTag | null; sortOrder?: ActionSortOrder }
): Promise<PaginatedActionsResult> {
    return getPaginatedActionsCached(locale, options?.page ?? 1, options?.limit ?? 18, options?.search ?? "", options?.tag ?? null, options?.sortOrder ?? "newest")
}

export async function getActionBySlug(slug: string, locale: AppLocale = DEFAULT_LOCALE): Promise<ActionDetailItem | null> {
    return getActionBySlugCached(slug, locale)
}

export async function getJobBySlug(slug: string, locale: AppLocale = DEFAULT_LOCALE): Promise<JobDetailItem | null> {
    return getJobBySlugCached(slug, locale)
}

export async function getTeamMembers(locale: AppLocale = DEFAULT_LOCALE): Promise<TeamMemberItem[]> {
    return getTeamMembersCached(locale)
}

export async function getJobSlugs(locale: AppLocale = DEFAULT_LOCALE): Promise<string[]> {
    return getJobSlugsCached(locale)
}

export async function getActionSlugs(): Promise<string[]> {
    return getActionSlugsCached()
}

export async function getBlogPostBySlug(slug: string, locale: AppLocale = DEFAULT_LOCALE): Promise<BlogPostItem | null> {
    return getBlogPostBySlugCached(slug, locale)
}

export async function getBlogPostSummaryBySlug(slug: string, locale: AppLocale = DEFAULT_LOCALE): Promise<BlogPostSummary | null> {
    return getBlogPostSummaryBySlugCached(slug, locale)
}

export async function getBlogPosts(locale: AppLocale = DEFAULT_LOCALE, options?: { page?: number; limit?: number; category?: string | null }): Promise<PaginatedBlogPostsResult> {
    return getBlogPostsCached(locale, options?.page ?? 1, options?.limit ?? BLOG_PAGE_SIZE, options?.category ?? null)
}

export async function getBlogCategories(locale: AppLocale = DEFAULT_LOCALE): Promise<BlogCategoryItem[]> {
    return getBlogCategoriesCached(locale)
}

export async function getBlogSlugs(locale: AppLocale = DEFAULT_LOCALE): Promise<string[]> {
    return getBlogSlugsCached(locale)
}

export async function getGlobal<S extends GlobalSlug>(slug: S, locale: AppLocale = DEFAULT_LOCALE): Promise<Config["globals"][S] | null> {
    return (await getGlobalCached(slug, locale)) as Config["globals"][S] | null
}

export async function getLicenseContent(locale: AppLocale = DEFAULT_LOCALE): Promise<LicenseContent | null> {
    return getLicenseContentCached(locale)
}
