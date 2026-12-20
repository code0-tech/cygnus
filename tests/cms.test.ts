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
mock.module("@/lib/cms.config", { namedExports: { getCmsClient: async () => ({ find }) } })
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
