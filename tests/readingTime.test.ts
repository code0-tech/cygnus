import assert from "node:assert/strict"
import test from "node:test"
import { getReadingTimeMinutes, withReadingTime } from "@/lib/readingTime"

function lexicalContent(wordCount: number) {
    const text = Array.from({ length: wordCount }, (_, index) => `word${index}`).join(" ")
    return { root: { type: "root", children: [{ type: "paragraph", children: [{ type: "text", text }] }] } }
}

test("estimates at least one minute of reading time", () => {
    assert.equal(getReadingTimeMinutes(null), 1)
    assert.equal(getReadingTimeMinutes(lexicalContent(10)), 1)
    assert.equal(getReadingTimeMinutes(lexicalContent(401)), 3)
})

test("stores the reading time when the content is written", () => {
    const data = withReadingTime({ title: "Post", content: lexicalContent(450) })

    assert.equal(data.readingTimeMinutes, 3)
    assert.equal(data.title, "Post")
})

test("keeps the stored reading time when the content is not part of the write", () => {
    const data = { isPinned: true, readingTimeMinutes: 4 }

    assert.equal(withReadingTime(data), data)
})
