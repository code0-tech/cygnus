import assert from "node:assert/strict"
import { mock, test } from "node:test"
import type { CollectionConfig, GlobalConfig } from "payload"

const revalidateTag = mock.fn((..._args: unknown[]) => {})
const unstable_cache = mock.fn((fn: (...args: unknown[]) => Promise<unknown>, _keyParts: string[], _options: unknown) => fn)
mock.module("next/cache", { namedExports: { revalidateTag, unstable_cache } })

const { CMS_CACHE_TAG, cacheCmsQuery, revalidateCmsCache, withCmsRevalidation, withGlobalCmsRevalidation } = await import("../src/lib/cmsCache")

type Hook = (args: { doc: unknown }) => unknown

test("CMS queries are cached across requests under the shared tag with a time-based safety net", async () => {
    unstable_cache.mock.resetCalls()
    const query = cacheCmsQuery("getFooter", async (locale: string) => ({ locale }))

    assert.deepEqual(await query("de"), { locale: "de" })
    const [, keyParts, options] = unstable_cache.mock.calls[0].arguments
    assert.deepEqual(keyParts, ["cms", "getFooter"])
    assert.deepEqual(options, { tags: [CMS_CACHE_TAG], revalidate: 3600 })
})

test("revalidation expires the CMS tag immediately", () => {
    revalidateTag.mock.resetCalls()
    revalidateCmsCache()

    assert.deepEqual(revalidateTag.mock.calls[0].arguments, [CMS_CACHE_TAG, { expire: 0 }])
})

test("revalidation outside a Next.js request does not break the Payload operation", () => {
    revalidateTag.mock.mockImplementationOnce(() => {
        throw new Error("Invariant: static generation store missing")
    })
    const warn = mock.method(console, "warn", () => {})

    assert.doesNotThrow(() => revalidateCmsCache())
    assert.equal(warn.mock.callCount(), 1)
    warn.mock.restore()
})

test("collection hooks are appended after existing hooks and return the document unchanged", () => {
    const existing = mock.fn(({ doc }: { doc: unknown }) => doc)
    const collection = withCmsRevalidation({ slug: "pages", fields: [], hooks: { afterChange: [existing], beforeValidate: [] } } as unknown as CollectionConfig)

    assert.equal(collection.hooks?.afterChange?.[0], existing)
    assert.equal(collection.hooks?.afterChange?.length, 2)
    assert.equal(collection.hooks?.afterDelete?.length, 1)
    assert.deepEqual(collection.hooks?.beforeValidate, [])

    revalidateTag.mock.resetCalls()
    const doc = { id: 1 }
    assert.equal((collection.hooks!.afterChange![1] as unknown as Hook)({ doc }), doc)
    assert.equal((collection.hooks!.afterDelete![0] as unknown as Hook)({ doc }), doc)
    assert.equal(revalidateTag.mock.callCount(), 2)
})

test("global hooks revalidate after changes", () => {
    const global = withGlobalCmsRevalidation({ slug: "footer", fields: [] } as unknown as GlobalConfig)

    revalidateTag.mock.resetCalls()
    const doc = { footer: true }
    assert.equal((global.hooks!.afterChange![0] as unknown as Hook)({ doc }), doc)
    assert.equal(revalidateTag.mock.callCount(), 1)
})
