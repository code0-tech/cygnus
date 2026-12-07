import "server-only"

import { extractActionModuleInfo, fetchMediaJson } from "@/lib/actionExtraction"
import { DEFAULT_LOCALE, type AppLocale } from "@/lib/i18n"
import type { NavigationData } from "@/lib/navigation"
import type { SubscriptionSelectionDefaults } from "@/lib/subscription/types"
import { getPayloadClient } from "@/lib/payloadClient"
import { getReadingTimeMinutes } from "@/lib/readingTime"
import { cacheCmsQuery } from "@/lib/cmsCache"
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

export type ActionItem = Pick<Action, "id" | "identifier" | "module" | "tags" | "createdAt"> & {
    slug: string
    title: string
    shortDescription?: string | null
    description?: string | null
    icon?: string
    brandColor1?: string
    brandColor2?: string
    documentation?: string | null
    references?: Array<number | ActionItem> | null
}
export type ActionTag = NonNullable<Action["tags"]>[number]
export type ActionSortOrder = "newest" | "oldest"
export interface PaginatedActionsResult {
    actions: ActionItem[]
    hasNextPage: boolean
    nextPage: number | null
    totalDocs: number
}
type ActionDetailItem = ActionItem

export type JobItem = Pick<Job, "id" | "title" | "slug" | "category" | "type" | "location" | "description" | "order">
type JobDetailItem = Pick<Job, "id" | "title" | "slug" | "category" | "type" | "location" | "description" | "order" | "content">
export type TeamMemberItem = Pick<TeamMember, "id" | "name" | "image" | "shortDescription" | "about" | "role" | "joinedAt">
export type BlogPostItem = Pick<Blog, "id" | "title" | "slug" | "content" | "createdAt" | "updatedAt" | "shortDescription" | "isPinned" | "heroMediaType" | "heroPlaygroundUrl"> & {
    heroImage?: (number | null) | Media
    meta?: Blog["meta"]
    author: number | Pick<TeamMember, "name" | "image" | "role">
    category?: (number | null) | BlogCategoryItem
    readingTimeMinutes?: number
}
export type BlogCategoryItem = Pick<BlogCategory, "id" | "title" | "slug">

/** Page size shared by the initial server render and "load more", so pages line up without gaps. */
export const BLOG_PAGE_SIZE = 11

interface PaginatedBlogPostsResult {
    posts: BlogPostItem[]
    hasNextPage: boolean
    nextPage: number | null
    totalDocs: number
}

function sortBlogPosts(posts: BlogPostItem[]): BlogPostItem[] {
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

const getLandingPageCached = cache(
    cacheCmsQuery("getLandingPage", async (cachedSlug: string, cachedLocale: AppLocale): Promise<Page | null> => {
        return cmsFindOne(`getLandingPage(${cachedSlug}, ${cachedLocale})`, null, {
            collection: "pages",
            locale: cachedLocale,
            fallbackLocale: DEFAULT_LOCALE,
            where: { slug: { equals: cachedSlug } },
            limit: 1,
            depth: 2,
            pagination: false,
        })
    })
)

const getCustomLandingPageCached = cache(
    cacheCmsQuery("getCustomLandingPage", async (customSlug: string, locale: AppLocale): Promise<Page | null> => {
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
        })
    })
)

const getCustomLandingPageSlugsCached = cache(
    cacheCmsQuery("getCustomLandingPageSlugs", async (locale: AppLocale): Promise<string[]> => {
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
    cacheCmsQuery("getNavigation", async (locale: AppLocale): Promise<NavigationData | null> => {
        return cmsFindGlobal<Navigation>(`getNavigation(${locale})`, null, {
            slug: "navigation",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            depth: 2,
        })
    })
)

const getFooterCached = cache(
    cacheCmsQuery("getFooter", async (locale: AppLocale): Promise<Footer | null> => {
        return cmsFindGlobal(`getFooter(${locale})`, null, {
            slug: "footer",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            depth: 1,
        })
    })
)

const getCookieBannerCached = cache(
    cacheCmsQuery("getCookieBanner", async (locale: AppLocale): Promise<CookieBanner | null> => {
        return cmsFindGlobal(`getCookieBanner(${locale})`, null, {
            slug: "cookie-banner",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            depth: 0,
        })
    })
)

const getJobsCached = cache(
    cacheCmsQuery("getJobs", async (locale: AppLocale): Promise<JobItem[]> => {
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

async function enrichAction(action: Action): Promise<ActionItem> {
    const module = typeof action.module === "number" ? undefined : action.module
    const moduleJson = await fetchMediaJson(module).catch(() => null)
    const moduleInfo = extractActionModuleInfo(moduleJson)
    const slug = moduleInfo?.identifier || action.identifier || `action-${action.id}`
    const title = moduleInfo?.title || slug

    return {
        id: action.id,
        identifier: action.identifier,
        module: action.module,
        createdAt: action.createdAt,
        slug,
        title,
        shortDescription: moduleInfo?.description || null,
        description: moduleInfo?.description || null,
        icon: moduleInfo?.icon,
        brandColor1: moduleInfo?.brandColor1,
        brandColor2: moduleInfo?.brandColor2,
        documentation: moduleInfo?.documentation || null,
        tags: action.tags,
        references: action.references?.map((reference) => (typeof reference === "number" ? reference : reference.id)) ?? null,
    }
}

async function enrichActions(actions: Action[], sortByTitle = true): Promise<ActionItem[]> {
    const enrichedActions = await Promise.all(actions.map((action) => enrichAction(action)))
    const enrichedActionsById = new Map(enrichedActions.map((action) => [action.id, action]))

    const resolvedActions = enrichedActions.map((action) => ({
        ...action,
        references:
            action.references
                ?.map((reference) => enrichedActionsById.get(typeof reference === "number" ? reference : reference.id))
                .filter((reference): reference is ActionItem => Boolean(reference)) ?? null,
    }))

    return sortByTitle ? resolvedActions.sort((a, b) => a.title.localeCompare(b.title)) : resolvedActions
}

const getActionsCached = cache(
    cacheCmsQuery("getActions", async (locale: AppLocale): Promise<ActionItem[]> => {
        const actions = await cmsFindMany(`getActions(${locale})`, [], {
            collection: "actions",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            sort: "createdAt",
            pagination: false,
            depth: 1,
            select: {
                module: true,
                identifier: true,
                tags: true,
                references: true,
                createdAt: true,
            },
        })

        return enrichActions(actions)
    })
)

const getPaginatedActionsCached = cache(async (locale: AppLocale, page: number, limit: number, search: string, tag: ActionTag | null, sortOrder: ActionSortOrder): Promise<PaginatedActionsResult> => {
    const normalizedSearch = search.trim().toLowerCase()

    if (normalizedSearch) {
        const matchingActions = (await getActionsCached(locale))
            .filter((action) => {
                const searchable = [action.title, action.shortDescription, action.description, ...(action.tags ?? [])].filter(Boolean).join(" ").toLowerCase()
                return searchable.includes(normalizedSearch) && (!tag || action.tags?.includes(tag))
            })
            .toSorted((left, right) => {
                const difference = new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
                return sortOrder === "newest" ? difference : -difference
            })
        const offset = (page - 1) * limit
        const actions = matchingActions.slice(offset, offset + limit)
        const nextPage = offset + actions.length < matchingActions.length ? page + 1 : null

        return {
            actions,
            hasNextPage: nextPage !== null,
            nextPage,
            totalDocs: matchingActions.length,
        }
    }

    return getPaginatedActionsPage(locale, page, limit, tag, sortOrder)
})

// Only the database branch is cached; searches filter the cached action list in memory, so arbitrary search strings
// never become cache keys.
const getPaginatedActionsPage = cacheCmsQuery(
    "getPaginatedActionsPage",
    async (locale: AppLocale, page: number, limit: number, tag: ActionTag | null, sortOrder: ActionSortOrder): Promise<PaginatedActionsResult> => {
        return withCmsFallback(`getPaginatedActions(${locale}, ${page}, ${limit}, ${tag ?? "all"}, ${sortOrder})`, { actions: [], hasNextPage: false, nextPage: null, totalDocs: 0 }, async () => {
            const payload = await getPayloadClient()
            const result = await payload.find({
                collection: "actions",
                locale,
                fallbackLocale: DEFAULT_LOCALE,
                sort: sortOrder === "newest" ? "-createdAt" : "createdAt",
                page,
                limit,
                pagination: true,
                depth: 1,
                where: tag ? { tags: { contains: tag } } : undefined,
                select: {
                    module: true,
                    identifier: true,
                    tags: true,
                    references: true,
                    createdAt: true,
                },
            })

            return {
                actions: await enrichActions(result.docs as Action[], false),
                hasNextPage: result.hasNextPage,
                nextPage: result.nextPage ?? null,
                totalDocs: result.totalDocs,
            }
        })
    }
)

const getJobBySlugCached = cache(
    cacheCmsQuery("getJobBySlug", async (slug: string, locale: AppLocale): Promise<JobDetailItem | null> => {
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
    const actions = await getActionsCached(locale)
    return actions.find((action) => action.slug === slug) ?? null
})

const getTeamMembersCached = cache(
    cacheCmsQuery("getTeamMembers", async (locale: AppLocale): Promise<TeamMemberItem[]> => {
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
    cacheCmsQuery("getJobSlugs", async (locale: AppLocale): Promise<string[]> => {
        return cmsFindSlugs(`getJobSlugs(${locale})`, locale, "jobs")
    })
)

const getActionSlugsCached = cache(
    cacheCmsQuery("getActionSlugs", async (locale: AppLocale): Promise<string[]> => {
        return cmsFindSlugs(`getActionSlugs(${locale})`, locale, "actions")
    })
)

const getBlogPostBySlugCached = cache(
    cacheCmsQuery("getBlogPostBySlug", async (slug: string, locale: AppLocale): Promise<BlogPostItem | null> => {
        const post = await cmsFindOne<BlogPostItem>(`getBlogPostBySlug(${slug}, ${locale})`, null, {
            collection: "blog",
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            depth: 2,
            where: { slug: { equals: slug } },
            limit: 1,
            pagination: false,
        })

        return post ? { ...post, readingTimeMinutes: getReadingTimeMinutes(post.content) } : null
    })
)

const getBlogPostsCached = cache(
    cacheCmsQuery("getBlogPosts", async (locale: AppLocale, page: number, limit: number, category: string | null): Promise<PaginatedBlogPostsResult> => {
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
                    select: {
                        title: true,
                        slug: true,
                        isPinned: true,
                        content: true,
                        shortDescription: true,
                        createdAt: true,
                        heroImage: true,
                        heroMediaType: true,
                        heroPlaygroundUrl: true,
                        author: true,
                        category: true,
                    },
                    populate: {
                        "blog-categories": { title: true, slug: true },
                    },
                })

                return {
                    posts: sortBlogPosts(((result.docs as BlogPostItem[]) ?? []).map((post) => ({ ...post, readingTimeMinutes: getReadingTimeMinutes(post.content) }))),
                    hasNextPage: result.hasNextPage,
                    nextPage: result.nextPage ?? null,
                    totalDocs: result.totalDocs,
                }
            }
        )
    })
)

const getBlogCategoriesCached = cache(
    cacheCmsQuery("getBlogCategories", async (locale: AppLocale): Promise<BlogCategoryItem[]> => {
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
    cacheCmsQuery("getBlogSlugs", async (locale: AppLocale): Promise<string[]> => {
        return cmsFindSlugs(`getBlogSlugs(${locale})`, locale, "blog")
    })
)

const GLOBAL_DEPTH: Partial<Record<GlobalSlug, number>> = { subscriptionConfig: 1 }

const getGlobalCached = cache(
    cacheCmsQuery("getGlobal", async (slug: GlobalSlug, locale: AppLocale) => {
        return cmsFindGlobal<Config["globals"][GlobalSlug]>(`getGlobal(${slug}, ${locale})`, null, {
            slug,
            locale,
            fallbackLocale: DEFAULT_LOCALE,
            depth: GLOBAL_DEPTH[slug] ?? 0,
        })
    })
)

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

export async function getActions(locale: AppLocale = DEFAULT_LOCALE): Promise<ActionItem[]> {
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

export async function getActionSlugs(locale: AppLocale = DEFAULT_LOCALE): Promise<string[]> {
    return getActionSlugsCached(locale)
}

export async function getBlogPostBySlug(slug: string, locale: AppLocale = DEFAULT_LOCALE): Promise<BlogPostItem | null> {
    return getBlogPostBySlugCached(slug, locale)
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
