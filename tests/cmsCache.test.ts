import assert from "node:assert/strict"
import { beforeEach, mock, test } from "node:test"
import type { CollectionConfig, Field, GlobalConfig } from "payload"

// In-memory stand-in for the Next.js data cache that honours tags like the real one.
const cacheStore = new Map<string, { value: unknown; tags: readonly string[] }>()
const revalidateTag = mock.fn((tag: string, _profile?: unknown) => {
    for (const [key, entry] of cacheStore) if (entry.tags.includes(tag)) cacheStore.delete(key)
})
const unstable_cache = mock.fn((fn: (...args: unknown[]) => Promise<unknown>, keyParts: string[], options: { tags: string[] }) => {
    return async (...args: unknown[]) => {
        const key = JSON.stringify([keyParts, args])
        const hit = cacheStore.get(key)
        if (hit) return hit.value
        const value = await fn(...args)
        cacheStore.set(key, { value, tags: options.tags })
        return value
    }
})
mock.module("next/cache", { namedExports: { revalidateTag, unstable_cache } })

const {
    CMS_COLLECTION_RELATIONS,
    CMS_GLOBAL_RELATIONS,
    cacheCmsQuery,
    cmsCacheTags,
    cmsCollectionTag,
    cmsGlobalTag,
    globalDependencies,
    revalidateCmsTags,
    withCmsRevalidation,
    withCollectionRelations,
    withGlobalCmsRevalidation,
} = await import("../src/lib/cmsCache")

type Hook = (args: { doc: unknown }) => unknown

beforeEach(() => {
    cacheStore.clear()
    revalidateTag.mock.resetCalls()
    unstable_cache.mock.resetCalls()
})

function collectionHooks(slug: string) {
    const collection = withCmsRevalidation({ slug, fields: [] } as unknown as CollectionConfig)
    return {
        change: (doc: unknown = { id: 1 }) => (collection.hooks!.afterChange![0] as unknown as Hook)({ doc }),
        remove: (doc: unknown = { id: 1 }) => (collection.hooks!.afterDelete![0] as unknown as Hook)({ doc }),
    }
}

function globalHook(slug: string) {
    const global = withGlobalCmsRevalidation({ slug, fields: [] } as unknown as GlobalConfig)
    return (doc: unknown = {}) => (global.hooks!.afterChange![0] as unknown as Hook)({ doc })
}

test("CMS queries are tagged with the resources they read and keep the time-based safety net", async () => {
    const query = cacheCmsQuery("getFooter", globalDependencies("footer"), async (locale: string) => ({ locale }))

    assert.deepEqual(await query("de"), { locale: "de" })
    const [, keyParts, options] = unstable_cache.mock.calls[0].arguments
    assert.deepEqual(keyParts, ["cms", "getFooter"])
    assert.deepEqual(options, { tags: ["cms:collection:media", "cms:global:footer"], revalidate: 3600 })
})

test("no query uses a shared tag that every content change would invalidate", () => {
    assert.deepEqual(cmsCacheTags({ collections: ["jobs"] }), ["cms:collection:jobs"])
    assert.deepEqual(cmsCacheTags({ globals: ["cookie-banner"] }), ["cms:global:cookie-banner"])
    assert.throws(() => cmsCacheTags({}), /at least one/)
})

test("tags are deduplicated and stable regardless of declaration order", () => {
    assert.deepEqual(cmsCacheTags({ collections: ["media", "blog", "media"], globals: ["footer"] }), cmsCacheTags({ globals: ["footer"], collections: ["blog", "media"] }))
})

test("relations are followed transitively, so pages depend on what embedded blog posts embed", () => {
    assert.deepEqual(new Set(withCollectionRelations("pages")), new Set(["pages", "media", "blog", "actions", "blog-categories", "team-members"]))
    assert.deepEqual(new Set(withCollectionRelations("blog")), new Set(["blog", "media", "blog-categories", "team-members"]))
    assert.deepEqual(new Set(withCollectionRelations("team-members")), new Set(["team-members", "media"]))
    assert.deepEqual(withCollectionRelations("jobs"), ["jobs"])
    // Self-references (action -> referenced actions) terminate.
    assert.deepEqual(new Set(withCollectionRelations("actions")), new Set(["actions", "media"]))
})

test("collection hooks only expire the changed collection's tag", () => {
    collectionHooks("jobs").change()
    collectionHooks("media").remove()

    assert.deepEqual(
        revalidateTag.mock.calls.map((call) => call.arguments),
        [
            [cmsCollectionTag("jobs"), { expire: 0 }],
            [cmsCollectionTag("media"), { expire: 0 }],
        ]
    )
})

test("global hooks only expire the changed global's tag", () => {
    globalHook("footer")()

    assert.deepEqual(revalidateTag.mock.calls[0].arguments, [cmsGlobalTag("footer"), { expire: 0 }])
    assert.equal(revalidateTag.mock.callCount(), 1)
})

test("collection hooks are appended after existing hooks and return the document unchanged", () => {
    const existing = mock.fn(({ doc }: { doc: unknown }) => doc)
    const collection = withCmsRevalidation({ slug: "pages", fields: [], hooks: { afterChange: [existing], beforeValidate: [] } } as unknown as CollectionConfig)

    assert.equal(collection.hooks?.afterChange?.[0], existing)
    assert.equal(collection.hooks?.afterChange?.length, 2)
    assert.equal(collection.hooks?.afterDelete?.length, 1)
    assert.deepEqual(collection.hooks?.beforeValidate, [])

    const doc = { id: 1 }
    assert.equal((collection.hooks!.afterChange![1] as unknown as Hook)({ doc }), doc)
    assert.equal((collection.hooks!.afterDelete![0] as unknown as Hook)({ doc }), doc)
    assert.equal(globalHook("errors")(doc), doc)
})

test("revalidation outside a Next.js request does not break the Payload operation", () => {
    revalidateTag.mock.mockImplementationOnce(() => {
        throw new Error("Invariant: static generation store missing")
    })
    const warn = mock.method(console, "warn", () => {})

    assert.doesNotThrow(() => revalidateCmsTags([cmsCollectionTag("blog")]))
    assert.doesNotThrow(() => collectionHooks("blog").change())
    assert.equal(warn.mock.callCount(), 1)
    warn.mock.restore()
})

test("content updates reach exactly the cached reads that render them", async () => {
    const content = { page: "v1", post: "v1", job: "v1", media: "v1", footer: "v1", cookie: "v1" }
    const reads = { page: 0, post: 0, jobs: 0, footer: 0, cookie: 0 }

    const getPage = cacheCmsQuery("getLandingPage", { collections: withCollectionRelations("pages") }, async () => {
        reads.page++
        return `${content.page}/${content.post}/${content.media}`
    })
    const getPost = cacheCmsQuery("getBlogPostBySlug", { collections: withCollectionRelations("blog") }, async () => {
        reads.post++
        return `${content.post}/${content.media}`
    })
    const getJobs = cacheCmsQuery("getJobs", { collections: ["jobs"] }, async () => {
        reads.jobs++
        return content.job
    })
    const getFooter = cacheCmsQuery("getFooter", globalDependencies("footer"), async () => {
        reads.footer++
        return `${content.footer}/${content.media}`
    })
    const getCookieBanner = cacheCmsQuery("getCookieBanner", globalDependencies("cookie-banner"), async () => {
        reads.cookie++
        return content.cookie
    })
    const readAll = () => Promise.all([getPage(), getPost(), getJobs(), getFooter(), getCookieBanner()])

    await readAll()
    await readAll()
    assert.deepEqual(reads, { page: 1, post: 1, jobs: 1, footer: 1, cookie: 1 }, "repeated reads are served from the cache")

    content.job = "v2"
    collectionHooks("jobs").change()
    assert.deepEqual(await readAll(), ["v1/v1/v1", "v1/v1", "v2", "v1/v1", "v1"])
    assert.deepEqual(reads, { page: 1, post: 1, jobs: 2, footer: 1, cookie: 1 }, "a job edit leaves pages, posts and globals cached")

    content.post = "v2"
    collectionHooks("blog").change()
    assert.deepEqual(await readAll(), ["v1/v2/v1", "v2/v1", "v2", "v1/v1", "v1"])
    assert.deepEqual(reads, { page: 2, post: 2, jobs: 2, footer: 1, cookie: 1 }, "a post edit refreshes pages that embed post teasers")

    content.media = "v2"
    collectionHooks("media").change()
    assert.deepEqual(await readAll(), ["v1/v2/v2", "v2/v2", "v2", "v1/v2", "v1"])
    assert.deepEqual(reads, { page: 3, post: 3, jobs: 2, footer: 2, cookie: 1 }, "a shared media edit refreshes everything that shows media")

    content.footer = "v2"
    globalHook("footer")()
    assert.deepEqual(await readAll(), ["v1/v2/v2", "v2/v2", "v2", "v2/v2", "v1"])
    assert.deepEqual(reads, { page: 3, post: 3, jobs: 2, footer: 3, cookie: 1 }, "a global edit only refreshes that global")

    content.media = "v3"
    collectionHooks("media").remove()
    assert.equal(await getPage(), "v1/v2/v3", "deleting media refreshes its dependents too")
})

type FieldLike = { relationTo?: string | string[]; fields?: FieldLike[]; tabs?: { fields: FieldLike[] }[]; blocks?: { fields: FieldLike[] }[] }

function relationTargets(fields: readonly Field[] | FieldLike[]): Set<string> {
    const targets = new Set<string>()
    const visit = (list: FieldLike[]) => {
        for (const field of list) {
            for (const target of [field.relationTo ?? []].flat()) targets.add(target)
            if (field.fields) visit(field.fields)
            for (const tab of field.tabs ?? []) visit(tab.fields)
            for (const block of field.blocks ?? []) visit(block.fields)
        }
    }
    visit(fields as FieldLike[])
    return targets
}

test("the relation map covers every relationship and upload field of the Payload configs", async () => {
    const [{ Pages }, { Blog }, { Actions }, { TeamMembers }, { Media }, { Jobs }, { BlogCategories }] = await Promise.all([
        import("../src/collections/pages"),
        import("../src/collections/blog"),
        import("../src/collections/actions"),
        import("../src/collections/teamMembers"),
        import("../src/collections/media"),
        import("../src/collections/jobs"),
        import("../src/collections/blogCategories"),
    ])
    for (const collection of [Pages, Blog, Actions, TeamMembers, Media, Jobs, BlogCategories]) {
        const declared = new Set<string>(CMS_COLLECTION_RELATIONS[collection.slug as keyof typeof CMS_COLLECTION_RELATIONS])
        for (const target of relationTargets(collection.fields)) {
            assert.ok(declared.has(target), `${collection.slug} relates to ${target} but CMS_COLLECTION_RELATIONS does not list it`)
        }
    }

    const globals = await Promise.all(
        ["navigation", "footer", "subscriptionConfig", "cookieBanner", "checkout", "errors", "licenses", "licenseDialogs", "licenseToasts"].map(
            async (file) => Object.values(await import(`../src/globals/${file}`))[0] as GlobalConfig
        )
    )
    for (const global of globals) {
        const declared = new Set<string>(CMS_GLOBAL_RELATIONS[global.slug as keyof typeof CMS_GLOBAL_RELATIONS] ?? [])
        for (const target of relationTargets(global.fields)) {
            assert.ok(declared.has(target), `global ${global.slug} relates to ${target} but CMS_GLOBAL_RELATIONS does not list it`)
        }
    }
})
