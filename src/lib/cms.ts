import "server-only"

import type { ExtractedFlowType, ExtractedFunctionDefinition } from "@/lib/actionExtraction"
import { DEFAULT_LOCALE, type AppLocale } from "@/lib/i18n"
import type { SubscriptionSelectionDefaults } from "@/lib/subscription/types"
import { cms } from "@/lib/cms.config"
import { blogSummary } from "@code0-tech/cygnus-cms/queries"
import { getReadingTimeMinutes } from "@code0-tech/cygnus-cms/reading-time"
import { getActionIconSvg } from "@/lib/icons/actionIcons"
import type { Action, Blog, BlogCategory, Checkout, Config, Job, Media, SubscriptionConfig, TeamMember } from "@/lib/contentTypes"
import type { Blocks } from "@code0-tech/cygnus-cms/portable-types"
import { cache } from "react"

export type HeroLayoutBlock = Blocks["hero"]
export type OffsetCardsLayoutBlock = Blocks["offsetCards"]
export type InstallLayoutBlock = Blocks["install"]
export type SwipeCardsLayoutBlock = Blocks["swipeCards"]
export type BrandLayoutBlock = Blocks["brand"]
export type CtaLayoutBlock = Blocks["cta"]
export type CTAImageLayoutBlock = Blocks["ctaImage"]
export type FaqLayoutBlock = Blocks["faq"]
export type CardRowLayoutBlock = Blocks["cardRow"]
export type JobsLayoutBlock = Blocks["jobs"]
export type ContactLayoutBlock = Blocks["contact"]
export type BlogLayoutBlock = Blocks["blog"]
export type BlogCtaLayoutBlock = Blocks["blogCta"]
export type BlogPreviewLayoutBlock = Blocks["blogPreview"]
export type BorderLayoutBlock = Blocks["border"]
export type RoadmapLayoutBlock = Blocks["roadmap"]
export type ScrollCardsLayoutBlock = Blocks["scrollCards"]
export type StandaloneCardLayoutBlock = Blocks["standaloneCard"]
export type VideoLayoutBlock = Blocks["video"]
export type WideHeroLayoutBlock = Blocks["widehero"]
export type ListFeatureLayoutBlock = Blocks["listFeature"]
export type StatsLayoutBlock = Blocks["stats"]
export type FlowExampleLayoutBlock = Blocks["flowExample"]
export type PricingLayoutBlock = Blocks["pricing"]
export type SmallPricingLayoutBlock = Blocks["smallPricing"]
export type CompareApplicationLayoutBlock = Blocks["compareApplication"]
export type UseCaseLayoutBlock = Blocks["useCase"]
export type ActionPreviewLayoutBlock = Blocks["actionPreview"]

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
export type BlogPostSummary = ReturnType<typeof blogSummary>
/** A blog post with everything its detail page needs. */
export type BlogPostItem = Pick<Blog, "id" | "title" | "slug" | "content" | "createdAt" | "updatedAt" | "shortDescription" | "isPinned" | "heroMediaType" | "heroPlaygroundUrl"> & {
    heroImage?: (number | null) | Media
    meta?: Blog["meta"]
    author: number | Pick<TeamMember, "name" | "image" | "role">
    category?: (number | null) | BlogCategoryItem
    readingTimeMinutes: number
}

/** Page size shared by the initial server render and "load more", so pages line up without gaps. */
export const BLOG_PAGE_SIZE = 11

interface PaginatedBlogPostsResult {
    posts: BlogPostSummary[]
    hasNextPage: boolean
    nextPage: number | null
    totalDocs: number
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

type GlobalSlug = keyof Config["globals"]
type GlobalContent<S extends GlobalSlug> = Omit<Config["globals"][S], "id" | "updatedAt" | "createdAt">

export type CheckoutData = Checkout
export type ErrorsContent = GlobalContent<"errors">
export type LicenseToastsContent = GlobalContent<"license-toasts">
type LicenseDialogsContent = GlobalContent<"license-dialogs">
export type LicenseContent = GlobalContent<"licenses"> & LicenseDialogsContent

export function getLandingPage(slug = "main", locale: AppLocale = DEFAULT_LOCALE) {
    return cms.pages.bySlug(slug, locale)
}

export const getCustomLandingPage = cache((customSlug: string, locale: AppLocale = DEFAULT_LOCALE) =>
    cms.pages.first({ locale, where: { customPage: { equals: true }, customSlug: { equals: customSlug } } })
)

export const getCustomLandingPageSlugs = cache(async (locale: AppLocale = DEFAULT_LOCALE) => {
    const pages = await cms.pages.all({ locale, where: { customPage: { equals: true } } })
    return pages.flatMap((page) => page.customSlug ? [page.customSlug] : [])
})

export const getGlobal = cms.global
export const getNavigation = (locale: AppLocale = DEFAULT_LOCALE) => getGlobal("navigation", locale)
export const getFooter = (locale: AppLocale = DEFAULT_LOCALE) => getGlobal("footer", locale)
export const getCookieBanner = (locale: AppLocale = DEFAULT_LOCALE) => getGlobal("cookie-banner", locale)
export const getJobs = cache((locale: AppLocale = DEFAULT_LOCALE): Promise<JobItem[]> => cms.jobs.all({ locale, sort: "order" }))
export const getJobBySlug = (slug: string, locale: AppLocale = DEFAULT_LOCALE): Promise<JobDetailItem | null> => cms.jobs.bySlug(slug, locale)
export const getTeamMembers = cache((locale: AppLocale = DEFAULT_LOCALE): Promise<TeamMemberItem[]> =>
    cms.collection("team-members").all({ locale, sort: "name" })
)
export const getJobSlugs = cms.jobs.slugs
export const getActionSlugs = cms.actions.slugs
export const getBlogSlugs = cms.blog.slugs

/** Empty values are left out instead of being sent as null. */
function optional(value: string | null | undefined): string | undefined {
    return value || undefined
}

async function toActionCardItem(action: Action): Promise<ActionCardItem> {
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

async function toActionPreviewItem(action: Action): Promise<ActionPreviewItem> {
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

export const getActions = cache(async (locale: AppLocale = DEFAULT_LOCALE) => {
    const actions = await cms.actions.all({ locale, sort: ["title", "id"] })
    return Promise.all(actions.map(toActionPreviewItem))
})

const actionPage = cache(async (locale: AppLocale, page: number, limit: number, search: string, tag: ActionTag | null, order: ActionSortOrder) => {
    const { docs, ...pagination } = await cms.actions.search(search, {
        locale, page, limit, tag, sort: order === "newest" ? ["-createdAt", "-id"] : ["createdAt", "id"],
    })
    return { ...pagination, actions: await Promise.all(docs.map(toActionCardItem)) }
})

export async function getPaginatedActions(
    locale: AppLocale = DEFAULT_LOCALE,
    options?: { page?: number; limit?: number; search?: string; tag?: ActionTag | null; sortOrder?: ActionSortOrder }
): Promise<PaginatedActionsResult> {
    return actionPage(locale, options?.page ?? 1, options?.limit ?? 18, options?.search ?? "", options?.tag ?? null, options?.sortOrder ?? "newest")
}

export const getActionBySlug = cache(async (slug: string, locale: AppLocale = DEFAULT_LOCALE): Promise<ActionDetailItem | null> => {
    const action = await cms.actions.bySlug(slug, locale)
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

export const getBlogPostBySlug = cache(async (slug: string, locale: AppLocale = DEFAULT_LOCALE): Promise<BlogPostItem | null> => {
    const post = await cms.blog.bySlug(slug, locale)
    return post ? { ...post, readingTimeMinutes: post.readingTimeMinutes ?? getReadingTimeMinutes(post.content) } : null
})

export const getBlogPostSummaryBySlug = cache(async (slug: string, locale: AppLocale = DEFAULT_LOCALE) => {
    const post = await cms.blog.bySlug(slug, locale)
    return post ? blogSummary(post) : null
})

const blogPage = cache(async (locale: AppLocale, page: number, limit: number, category: string | null) => {
    const { docs, ...pagination } = await cms.blog.summaries({ locale, page, limit, category })
    return { ...pagination, posts: docs }
})

export async function getBlogPosts(locale: AppLocale = DEFAULT_LOCALE, options?: { page?: number; limit?: number; category?: string | null }): Promise<PaginatedBlogPostsResult> {
    return blogPage(locale, options?.page ?? 1, options?.limit ?? BLOG_PAGE_SIZE, options?.category ?? null)
}

export const getBlogCategories = cache((locale: AppLocale = DEFAULT_LOCALE): Promise<BlogCategoryItem[]> =>
    cms.collection("blog-categories").all({ locale, sort: ["order", "createdAt"] })
)

const getLicenseContentCached = cache(async (locale: AppLocale): Promise<LicenseContent | null> => {
    const [licenses, dialogs] = await Promise.all([getGlobal("licenses", locale), getGlobal("license-dialogs", locale)])
    if (!licenses || !dialogs) return null

    const { editor, subscriptionPreview, billing, cancel, upgrade } = dialogs
    return { ...licenses, editor, subscriptionPreview, billing, cancel, upgrade }
})

export async function getLicenseContent(locale: AppLocale = DEFAULT_LOCALE): Promise<LicenseContent | null> {
    return getLicenseContentCached(locale)
}
