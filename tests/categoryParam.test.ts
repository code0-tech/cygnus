import assert from "node:assert/strict"
import test from "node:test"
import { readCategoryParam, withCategoryParam } from "../src/hooks/useCategoryParam"

const ALLOWED = ["engineering", "data-storage"] as const

test("readCategoryParam returns an allowed category", () => {
    assert.equal(readCategoryParam("?category=data-storage", ALLOWED), "data-storage")
})

test("readCategoryParam treats missing and unknown values as all categories", () => {
    assert.equal(readCategoryParam("", ALLOWED), null)
    assert.equal(readCategoryParam("?category=removed", ALLOWED), null)
    assert.equal(readCategoryParam("?category=", ALLOWED), null)
})

test("withCategoryParam sets the category and keeps other params and the hash", () => {
    assert.equal(withCategoryParam("https://example.com/de/jobs?ref=x#list", "engineering"), "/de/jobs?ref=x&category=engineering#list")
})

test("withCategoryParam replaces an existing category", () => {
    assert.equal(withCategoryParam("https://example.com/en/blog?category=a", "b"), "/en/blog?category=b")
})

test("withCategoryParam removes the category for all categories", () => {
    assert.equal(withCategoryParam("https://example.com/en/blog?category=a&ref=x", null), "/en/blog?ref=x")
    assert.equal(withCategoryParam("https://example.com/en/blog?category=a", null), "/en/blog")
})
