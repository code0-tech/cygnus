import assert from "node:assert/strict"
import test from "node:test"
import { getMediaUrl } from "@/lib/media"
import { actionSearchText, extractActionMetadata } from "@/lib/actionExtraction"
import { readActionModuleFile } from "@/lib/actionModuleFile"

test("returns empty string for missing media URL", () => {
    assert.equal(getMediaUrl(null), "")
    assert.equal(getMediaUrl(undefined), "")
})

test("keeps relative media URLs unchanged", () => {
    assert.equal(getMediaUrl("/api/media/file/example.png"), "/api/media/file/example.png")
})

test("normalizes local Payload media URLs to relative paths", () => {
    assert.equal(getMediaUrl("http://localhost:3000/api/media/file/example.png?size=small"), "/api/media/file/example.png?size=small")
    assert.equal(getMediaUrl("http://127.0.0.1:3000/api/media/file/example.png"), "/api/media/file/example.png")
    assert.equal(getMediaUrl("https://0.0.0.0:3000/api/media/file/example.png"), "/api/media/file/example.png")
})

test("normalizes media URLs using the server origin set at runtime", () => {
    const previousServerUrl = process.env.SERVER_URL
    process.env.SERVER_URL = "https://staging.example.com"

    try {
        assert.equal(getMediaUrl("https://staging.example.com/api/media/file/example.png"), "/api/media/file/example.png")
        assert.equal(getMediaUrl("https://cdn.example.com/api/media/file/example.png"), "https://cdn.example.com/api/media/file/example.png")
        assert.equal(getMediaUrl("https://staging.example.com/external/image.png"), "https://staging.example.com/external/image.png")
    } finally {
        if (previousServerUrl === undefined) delete process.env.SERVER_URL
        else process.env.SERVER_URL = previousServerUrl
    }
})

test("normalizes browser media URLs against the browser origin without server environment access", () => {
    const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window")
    const previousServerUrl = process.env.SERVER_URL
    delete process.env.SERVER_URL
    Object.defineProperty(globalThis, "window", { configurable: true, value: { location: { origin: "https://staging.example.com" } } })

    try {
        assert.equal(getMediaUrl("https://staging.example.com/api/media/file/example.png?size=small"), "/api/media/file/example.png?size=small")
        assert.equal(getMediaUrl("https://cdn.example.com/api/media/file/example.png"), "https://cdn.example.com/api/media/file/example.png")
    } finally {
        if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow)
        else Reflect.deleteProperty(globalThis, "window")
        if (previousServerUrl === undefined) delete process.env.SERVER_URL
        else process.env.SERVER_URL = previousServerUrl
    }
})

test("extracts searchable action metadata and detail definitions from the uploaded module", async () => {
    const json = await readActionModuleFile("example-action.json")
    const metadata = extractActionMetadata(json, "stored-identifier")

    assert.equal(metadata.slug, "example-action")
    assert.equal(metadata.title, "Example Action")
    assert.equal(metadata.icon, "tabler:bolt")
    assert.equal(metadata.author, "code0-tech")
    assert.equal(metadata.events[0]?.identifier, "user_created")
    assert.ok(metadata.functions.length > 0)
    assert.match(actionSearchText(metadata, "stored-identifier", ["Developer Tools"]), /A simple example action Developer Tools stored-identifier/)
})

test("preserves the fallback slug for legacy actions without a module", () => {
    const metadata = extractActionMetadata(null, "action-123")
    assert.equal(metadata.slug, "action-123")
    assert.equal(metadata.title, "action-123")
    assert.deepEqual(metadata.events, [])
    assert.deepEqual(metadata.functions, [])
})

test("rejects filenames outside the media directory", async () => {
    await assert.rejects(readActionModuleFile("../package.json"), /valid upload filename/)
})
