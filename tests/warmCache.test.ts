import assert from "node:assert/strict"
import { test } from "node:test"
import { extractSitemapLocations, resolveWarmupOrigin, toLocalUrls, warmCache } from "../scripts/warm-cache.mjs"

const ORIGIN = "http://127.0.0.1:3000"

test("extracts and decodes every <loc> of a sitemap", () => {
    const xml = `<?xml version="1.0"?><urlset>
        <url><loc>https://codezero.build/en</loc><xhtml:link rel="alternate" href="https://codezero.build/de"/></url>
        <url><loc> https://codezero.build/en/blog/a?x=1&amp;y=2 </loc></url>
    </urlset>`

    assert.deepEqual(extractSitemapLocations(xml), ["https://codezero.build/en", "https://codezero.build/en/blog/a?x=1&y=2"])
})

test("maps sitemap URLs onto the local server and drops duplicates and invalid entries", () => {
    const urls = toLocalUrls(["https://codezero.build/en", "http://localhost:3000/en", "https://codezero.build/de/jobs?a=1", "not a url"], ORIGIN)

    assert.deepEqual(urls, [`${ORIGIN}/en`, `${ORIGIN}/de/jobs?a=1`])
})

test("targets the address the standalone server binds to", () => {
    assert.equal(resolveWarmupOrigin({}), "http://127.0.0.1:3000")
    assert.equal(resolveWarmupOrigin({ HOSTNAME: "0.0.0.0", PORT: "8080" }), "http://127.0.0.1:8080")
    assert.equal(resolveWarmupOrigin({ HOSTNAME: "a1b2c3d4" }), "http://a1b2c3d4:3000")
    assert.equal(resolveWarmupOrigin({ HOSTNAME: "x", CACHE_WARMUP_ORIGIN: "http://localhost:4000/ignored" }), "http://localhost:4000")
})

test("requests every sitemap URL once and counts failures without throwing", async () => {
    const requested: string[] = []
    const fetchImpl = (async (input: string | URL) => {
        const url = new URL(input)
        requested.push(url.pathname)

        if (url.pathname === "/sitemap.xml") return new Response("<urlset><url><loc>https://codezero.build/en</loc></url><url><loc>https://codezero.build/de</loc></url></urlset>")
        if (url.pathname === "/server-sitemap.xml") return new Response("<urlset><url><loc>https://codezero.build/en/blog/post</loc></url><url><loc>https://codezero.build/en</loc></url></urlset>")
        if (url.pathname === "/de") throw new Error("connection reset")
        if (url.pathname === "/en/blog/post") return new Response("missing", { status: 404 })
        return new Response("ok")
    }) as typeof fetch

    const summary = await warmCache({ origin: ORIGIN, fetchImpl, log: () => {} })

    assert.deepEqual(summary, { total: 3, ok: 1, failed: 2 })
    // One readiness probe, both sitemaps, then each page exactly once.
    assert.deepEqual(requested.filter((path) => !path.endsWith(".xml")).sort(), ["/de", "/en", "/en/blog/post"])
})

test("skips warming when the server never comes up", async () => {
    const fetchImpl = (async () => {
        throw new Error("ECONNREFUSED")
    }) as typeof fetch
    const messages: string[] = []

    const summary = await warmCache({ origin: ORIGIN, startupTimeoutMs: 1, fetchImpl, log: (message) => messages.push(message) })

    assert.deepEqual(summary, { total: 0, ok: 0, failed: 0 })
    assert.match(messages[0], /did not respond/)
})
