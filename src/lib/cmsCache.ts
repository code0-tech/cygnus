import { revalidateTag, unstable_cache } from "next/cache"
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig, GlobalAfterChangeHook, GlobalConfig } from "payload"
import type { Config } from "../payload-types"

/** Collections that hold site content. Users and Payload's internal collections are never rendered. */
export type CmsCollectionSlug = Exclude<keyof Config["collections"], "users" | `payload-${string}`>
export type CmsGlobalSlug = keyof Config["globals"]

/**
 * Collections a document embeds once its relations are populated (depth >= 1), including uploads inside rich text.
 * Must cover every `relationship`/`upload` field of the collection and the blocks it uses; a test checks this against
 * the Payload configs.
 */
export const CMS_COLLECTION_RELATIONS: Readonly<Record<CmsCollectionSlug, readonly CmsCollectionSlug[]>> = {
    media: [],
    pages: ["media", "blog", "actions"],
    actions: ["media", "actions"],
    jobs: [],
    blog: ["media", "blog-categories", "team-members"],
    "blog-categories": [],
    "team-members": ["media"],
}

/** Collections a global embeds once its relations are populated. */
export const CMS_GLOBAL_RELATIONS: Readonly<Partial<Record<CmsGlobalSlug, readonly CmsCollectionSlug[]>>> = {
    navigation: ["media"],
    footer: ["media"],
    subscriptionConfig: ["media"],
}

export function cmsCollectionTag(slug: CmsCollectionSlug): string {
    return `cms:collection:${slug}`
}

export function cmsGlobalTag(slug: CmsGlobalSlug): string {
    return `cms:global:${slug}`
}

/** What a cached CMS read depends on. A change to any listed resource invalidates the read. */
export interface CmsDependencies {
    collections?: readonly CmsCollectionSlug[]
    globals?: readonly CmsGlobalSlug[]
}

/** The collection plus every collection reachable through its relations (a page embeds blog posts, which embed media). */
export function withCollectionRelations(slug: CmsCollectionSlug): CmsCollectionSlug[] {
    const reached = new Set<CmsCollectionSlug>()
    const pending: CmsCollectionSlug[] = [slug]
    for (let next = pending.pop(); next; next = pending.pop()) {
        if (reached.has(next)) continue
        reached.add(next)
        pending.push(...CMS_COLLECTION_RELATIONS[next])
    }
    return [...reached]
}

/** A global and the collections (with their relations) it embeds. */
export function globalDependencies(slug: CmsGlobalSlug): CmsDependencies {
    return { globals: [slug], collections: [...new Set((CMS_GLOBAL_RELATIONS[slug] ?? []).flatMap(withCollectionRelations))] }
}

export function cmsCacheTags({ collections = [], globals = [] }: CmsDependencies): string[] {
    const tags = [...collections.map(cmsCollectionTag), ...globals.map(cmsGlobalTag)]
    if (tags.length === 0) throw new Error("A cached CMS query must depend on at least one collection or global.")
    return [...new Set(tags)].toSorted()
}

// Safety net for changes that bypass Payload hooks (direct SQL, other instances). Hook invalidation is the primary path.
const CMS_CACHE_REVALIDATE_SECONDS = 60 * 60

const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build" || process.env.npm_lifecycle_event === "build"

/**
 * Caches a CMS read across requests, tagged with every collection and global it reads, so only edits to those resources
 * invalidate it. Skipped during `next build`: builds may run without a database and would otherwise persist the CMS
 * fallbacks into the shipped data cache.
 */
export function cacheCmsQuery<Args extends unknown[], Result>(
    key: string,
    dependencies: CmsDependencies,
    fn: (...args: Args) => Promise<Result>
): (...args: Args) => Promise<Result> {
    const tags = cmsCacheTags(dependencies)
    if (isBuildPhase) return fn
    return unstable_cache(fn, ["cms", key], { tags, revalidate: CMS_CACHE_REVALIDATE_SECONDS })
}

export function revalidateCmsTags(tags: readonly string[]) {
    for (const tag of tags) {
        try {
            // expire: 0 so the next visitor gets fresh content instead of one more stale response.
            revalidateTag(tag, { expire: 0 })
        } catch (error) {
            // Outside a Next.js request (Payload CLI, migrations, scheduled jobs) there is no cache to invalidate.
            console.warn(`[cms] Cache revalidation of "${tag}" skipped:`, error instanceof Error ? error.message : error)
            return
        }
    }
}

/**
 * Reads embedding a collection list it among their dependencies (see `withCollectionRelations`), so expiring the
 * changed collection's tag also refreshes every page, post or global that shows one of its documents, e.g. a media edit.
 */
export function withCmsRevalidation(collection: CollectionConfig): CollectionConfig {
    const tags = [cmsCollectionTag(collection.slug as CmsCollectionSlug)]
    const afterChange: CollectionAfterChangeHook = ({ doc }) => {
        revalidateCmsTags(tags)
        return doc
    }
    const afterDelete: CollectionAfterDeleteHook = ({ doc }) => {
        revalidateCmsTags(tags)
        return doc
    }

    return {
        ...collection,
        hooks: {
            ...collection.hooks,
            afterChange: [...(collection.hooks?.afterChange ?? []), afterChange],
            afterDelete: [...(collection.hooks?.afterDelete ?? []), afterDelete],
        },
    }
}

export function withGlobalCmsRevalidation(global: GlobalConfig): GlobalConfig {
    const tags = [cmsGlobalTag(global.slug as CmsGlobalSlug)]
    const afterChange: GlobalAfterChangeHook = ({ doc }) => {
        revalidateCmsTags(tags)
        return doc
    }

    return {
        ...global,
        hooks: {
            ...global.hooks,
            afterChange: [...(global.hooks?.afterChange ?? []), afterChange],
        },
    }
}
