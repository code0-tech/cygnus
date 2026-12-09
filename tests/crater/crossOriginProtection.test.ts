import assert from "node:assert/strict"
import { after, before, test } from "node:test"
import { DELETE as deleteSession } from "../../src/app/api/crater/auth/session/route"
import { DELETE as deleteCustomer, PATCH as updateCustomer } from "../../src/app/api/crater/customer/route"
import { POST as exportLicense } from "../../src/app/api/crater/licenses/export/route"
import { POST as cancelSubscription } from "../../src/app/api/crater/subscriptions/cancel/route"
import { isCrossOriginMutation } from "@/lib/security/crossOriginProtection"

const previousServerUrl = process.env.SERVER_URL
before(() => {
    process.env.SERVER_URL = "https://code0.example"
})
after(() => {
    if (previousServerUrl === undefined) delete process.env.SERVER_URL
    else process.env.SERVER_URL = previousServerUrl
})

function request(method: string, headers: Record<string, string> = {}, url = "https://code0.example/api/crater/customer") {
    return new Request(url, { method, headers: { cookie: "crater_session=victim-token", ...headers } })
}

test("lets safe methods through regardless of their origin", () => {
    for (const method of ["GET", "HEAD", "OPTIONS"]) {
        assert.equal(isCrossOriginMutation(request(method, { origin: "https://evil.code0.example", "sec-fetch-site": "same-site" })), false)
    }
})

test("accepts same-origin and user-initiated mutations by Sec-Fetch-Site", () => {
    assert.equal(isCrossOriginMutation(request("POST", { "sec-fetch-site": "same-origin" })), false)
    assert.equal(isCrossOriginMutation(request("POST", { "sec-fetch-site": "none" })), false)
})

test("rejects same-site and cross-site mutations by Sec-Fetch-Site, even with a matching Origin", () => {
    for (const method of ["POST", "PATCH", "PUT", "DELETE"]) {
        assert.equal(isCrossOriginMutation(request(method, { "sec-fetch-site": "same-site", origin: "https://code0.example" })), true)
        assert.equal(isCrossOriginMutation(request(method, { "sec-fetch-site": "cross-site" })), true)
    }
})

test("falls back to Origin when Sec-Fetch-Site is absent", () => {
    assert.equal(isCrossOriginMutation(request("POST", { origin: "https://code0.example" })), false)
    assert.equal(isCrossOriginMutation(request("POST", { origin: "https://shop.code0.example" })), true)
    assert.equal(isCrossOriginMutation(request("POST", { origin: "http://code0.example" })), true)
    assert.equal(isCrossOriginMutation(request("POST", { origin: "null" })), true)
})

test("accepts the request origin when the app is reached under its internal address", () => {
    assert.equal(isCrossOriginMutation(request("POST", { origin: "http://localhost:3000" }, "http://localhost:3000/api/crater/customer")), false)
})

test("lets non-browser clients without Origin or Sec-Fetch-Site through", () => {
    assert.equal(isCrossOriginMutation(request("POST")), false)
})

test("Crater mutation routes reject sibling-subdomain requests before touching the session", async () => {
    const sibling = { origin: "https://evil.code0.example", "sec-fetch-site": "same-site" }
    const routes: Array<[(request: Request) => Promise<Response>, string, string]> = [
        [updateCustomer, "PATCH", "/api/crater/customer"],
        [deleteCustomer, "DELETE", "/api/crater/customer"],
        [cancelSubscription, "POST", "/api/crater/subscriptions/cancel"],
        [exportLicense, "POST", "/api/crater/licenses/export"],
        [deleteSession, "DELETE", "/api/crater/auth/session"],
    ]

    for (const [handler, method, path] of routes) {
        const response = await handler(request(method, sibling, `https://code0.example${path}`))
        assert.equal(response.status, 403, `${method} ${path}`)
        assert.deepEqual(await response.json(), { error: "Cross-origin requests are not allowed." })
        // The victim's session cookie must survive the rejected request.
        assert.equal(response.headers.get("set-cookie"), null, `${method} ${path}`)
    }
})
