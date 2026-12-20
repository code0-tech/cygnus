import assert from "node:assert/strict"
import test from "node:test"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { PlaygroundFrame } from "@/components/ui/PlaygroundFrame"
import { validatePlaygroundUrl } from "@/lib/playgroundUrl"

test("requires a valid playground URL only in playground mode", () => {
    assert.equal(validatePlaygroundUrl(undefined, { mediaType: "image" }), true)
    assert.equal(validatePlaygroundUrl(undefined, { mediaType: "playground" }), "A playground URL is required.")
    assert.equal(validatePlaygroundUrl("/en/playground", { mediaType: "playground" }), true)
    assert.equal(validatePlaygroundUrl("https://playground.example.com/demo", { mediaType: "playground" }), true)
    assert.equal(validatePlaygroundUrl("javascript:alert(1)", { mediaType: "playground" }), "The playground URL must use HTTP or HTTPS.")
})

test("renders the playground as a lazy iframe", () => {
    const markup = renderToStaticMarkup(React.createElement(PlaygroundFrame, { title: "Workflow playground", url: "https://playground.example.com/demo" }))

    assert.match(markup, /<iframe/)
    assert.match(markup, /src="https:\/\/playground\.example\.com\/demo"/)
    assert.match(markup, /loading="lazy"/)
    assert.match(markup, /title="Workflow playground"/)
})
