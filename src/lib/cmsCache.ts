import { revalidateTag, unstable_cache } from "next/cache"
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig, GlobalAfterChangeHook, GlobalConfig } from "payload"

/**
 * All CMS reads share one tag. Pages embed related documents (media, team members, referenced actions) at depth 1-2,
 * so precise per-document invalidation would be error-prone; content edits are rare enough to drop everything at once.
 */
export const CMS_CACHE_TAG = "cms"

// Safety net for changes that bypass Payload hooks (direct SQL, other instances). Hook invalidation is the primary path.
const CMS_CACHE_REVALIDATE_SECONDS = 60 * 60

const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build" || process.env.npm_lifecycle_event === "build"

/**
 * Caches a CMS read across requests. Skipped during `next build`: builds may run without a database and would otherwise
 * persist the CMS fallbacks into the shipped data cache.
 */
export function cacheCmsQuery<Args extends unknown[], Result>(key: string, fn: (...args: Args) => Promise<Result>): (...args: Args) => Promise<Result> {
    if (isBuildPhase) return fn
    return unstable_cache(fn, ["cms", key], { tags: [CMS_CACHE_TAG], revalidate: CMS_CACHE_REVALIDATE_SECONDS })
}

export function revalidateCmsCache() {
    try {
        // expire: 0 so the next visitor gets fresh content instead of one more stale response.
        revalidateTag(CMS_CACHE_TAG, { expire: 0 })
    } catch (error) {
        // Outside a Next.js request (Payload CLI, migrations, scheduled jobs) there is no cache to invalidate.
        console.warn("[cms] Cache revalidation skipped:", error instanceof Error ? error.message : error)
    }
}

const revalidateAfterCollectionChange: CollectionAfterChangeHook = ({ doc }) => {
    revalidateCmsCache()
    return doc
}

const revalidateAfterCollectionDelete: CollectionAfterDeleteHook = ({ doc }) => {
    revalidateCmsCache()
    return doc
}

const revalidateAfterGlobalChange: GlobalAfterChangeHook = ({ doc }) => {
    revalidateCmsCache()
    return doc
}

export function withCmsRevalidation(collection: CollectionConfig): CollectionConfig {
    return {
        ...collection,
        hooks: {
            ...collection.hooks,
            afterChange: [...(collection.hooks?.afterChange ?? []), revalidateAfterCollectionChange],
            afterDelete: [...(collection.hooks?.afterDelete ?? []), revalidateAfterCollectionDelete],
        },
    }
}

export function withGlobalCmsRevalidation(global: GlobalConfig): GlobalConfig {
    return {
        ...global,
        hooks: {
            ...global.hooks,
            afterChange: [...(global.hooks?.afterChange ?? []), revalidateAfterGlobalChange],
        },
    }
}
