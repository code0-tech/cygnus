import assert from "node:assert/strict"
import test, { mock } from "node:test"
import { renderToStaticMarkup } from "react-dom/server"
import { workspace, cygnusReader } from "@code0-tech/cygnus-cms/migration"

const find = async () => ({
    docs: [
        { id: 1, mimeType: "image/png", url: "/cygnus/hero.png", alt: "CMS photo" },
        { id: 2, mimeType: "application/json", url: "/cygnus/module.json" },
    ],
})
mock.module("@/components/animations/NodesAnimation", { namedExports: { NodesAnimation: () => null } })
mock.module("@/lib/cms.config", { namedExports: { cms: { collection: () => ({ find }) } } })
const { MarkdownContent } = await import("@/components/blog/MarkdownContent")

const text = (value: string) => ({ type: "text", text: value })
async function render(children: unknown[]) {
    const element = await MarkdownContent({
        content: { root: { type: "root", children } },
        headings: [{ id: "first", text: "First", level: 2 }],
        locale: "de",
    })
    return renderToStaticMarkup(element)
}

test("Cygnus blog headings retain their table of contents anchors", async () => {
    const html = await render([{ type: "heading", tag: "h2", children: [text("First")] }])
    assert.ok(html.includes('<h2 id="first"'))
})

test("Cygnus blog images skip missing or non-image uploads", async () => {
    const html = await render([1, 2, 99].map((value) => ({ type: "upload", value })))
    assert.ok(html.includes('src="/cygnus/hero.png"'))
    assert.doesNotMatch(html, /module.json/)
})
test("CMS custom blocks preserve code, graphs, triggers and playgrounds", async () => {
    const block = (blockType: string, source: string) => ({ type: "block", fields: { blockType, source, blockName: "Demo " + blockType } })
    const html = await render([
        { type: "block", fields: { blockType: "code", code: "x < y" } },
        block("graph", "Start -> Finish"),
        block("trigger", "event:string Name"),
        block("playground", "https://playground.codezero.build/demo"),
        block("playground", "javascript:alert(1)"),
    ])
    assert.ok(html.includes("x &lt; y"))
    assert.ok(html.includes("Finish"))
    assert.ok(html.includes("Demo trigger"))
    assert.ok(html.includes("Demo playground"))
    assert.doesNotMatch(html, /javascript:/)
})

const site = workspace()
const bundle = site.check(site.read())
for (const locale of ["en", "de"] as const) {
    test("Cygnus reads pages, globals and related blog documents in " + locale, () => {
        const reader = cygnusReader(bundle, locale)
        assert.ok(reader.list("pages").docs.some((page) => page.slug === "main" && page.layout.length))
        assert.ok(reader.get("navigation"))
        assert.ok(reader.list("blog").docs.some((post) => post.category?.slug))
        assert.ok(reader.list("actions").docs.some((action) => action.slug))
    })
}

test("typed SDK queries match the published index in both languages", async () => {
    const { createQueries, createQuerySource } = await import("@code0-tech/cygnus-cms/queries")
    const readers = site.readers()
    const source = createQuerySource(readers, async () => {})
    const cms = createQueries(async () => source)
    for (const locale of ["en", "de"] as const) {
        const reader = readers[locale]
        assert.deepEqual(await cms.pages.bySlug("main", locale), reader.bySlug("pages", "main"))
        for (const slug of ["navigation", "footer", "cookie-banner", "subscriptionConfig", "checkout", "licenses", "license-dialogs", "license-toasts", "errors"] as const) {
            assert.deepEqual(await cms.global(slug, locale), reader.get(slug) ?? null)
        }
        for (const kind of ["pages", "blog", "actions", "jobs", "media", "team-members", "blog-categories"] as const) {
            assert.deepEqual(await cms.collection(kind).all({ locale }), reader.list(kind, { limit: Number.MAX_SAFE_INTEGER }).docs)
        }
        assert.deepEqual(await cms.jobs.slugs(locale), reader.list("jobs").docs.map((job) => job.slug))
        const posts = reader.list("blog", { limit: 11 })
        const cards = await cms.blog.summaries({ locale, limit: 11 })
        assert.equal(cards.totalDocs, posts.totalDocs)
        assert.deepEqual(cards.docs.map((post) => post.id), posts.docs.map((post) => post.id))
        assert.ok(cards.docs.every((post) => !("content" in post) && Number(post.readingTimeMinutes) >= 1))
        const actions = await cms.actions.search("", { locale, limit: 18, sort: ["-createdAt", "-id"] })
        assert.deepEqual(actions.docs.map((action) => action.id), reader.list("actions", { limit: 18 }).docs.map((action) => action.id))
    }
})
