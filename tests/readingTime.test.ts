import assert from "node:assert/strict"
import test from "node:test"
import { getReadingTimeMinutes } from "@code0-tech/cygnus-cms/reading-time"
import { blogSummary } from "@code0-tech/cygnus-cms/queries"
import type { Blog } from "@code0-tech/cygnus-cms/types"

const post: Blog = {
    id: 1, title: "Test", slug: "test", author: 1, createdAt: "2026-01-01", updatedAt: "2026-01-01",
    content: {
        root: {
            type: "root", version: 1, direction: null, format: "", indent: 0,
            children: [{type: "paragraph", version: 1, children: [{type: "text", text: "word ".repeat(401)}]}],
        },
    },
}

test("estimates at least one minute of reading time", () => {
    assert.equal(getReadingTimeMinutes(null), 1)
    assert.equal(getReadingTimeMinutes({text: "short"}), 1)
    assert.equal(getReadingTimeMinutes(post.content), 3)
})

test("older posts without a stored reading time use the article body", () => {
    assert.equal(blogSummary(post).readingTimeMinutes, 3)
    assert.equal(post.readingTimeMinutes, undefined)
})

test("summaries retain the stored estimate without shipping the article body", () => {
    const card = blogSummary({ ...post, readingTimeMinutes: 4 })
    assert.equal(card.readingTimeMinutes, 4)
    assert.ok(!("content" in card))
})
