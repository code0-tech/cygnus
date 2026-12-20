import assert from "node:assert/strict"
import { createHmac } from "node:crypto"
import test, { mock, type TestContext } from "node:test"
import { registerHooks } from "node:module"
import { NextRequest } from "next/server"

registerHooks({
    resolve(specifier, context, nextResolve) {
        return nextResolve(specifier === "server-only" ? "next/dist/compiled/server-only/empty.js" : specifier, context)
    },
})

function setEnv(t: TestContext, key: string, value: string) {
    const previous = process.env[key]
    process.env[key] = value
    t.after(() => {
        if (previous === undefined) delete process.env[key]
        else process.env[key] = previous
    })
}
const sendEmail = mock.fn(async (_message: { to?: string; replyTo?: string }) => {})
const find = mock.fn(async () => ({ docs: [{ id: 1, title: "Engineer" }] }))
const importModule = mock.fn((identifier: string, metadata: unknown, bytes: Buffer) => ({ id: 1, identifier, mediaId: 2, status: "updated" }))
const getCmsClient = mock.fn(async () => ({ sendEmail, find, importModule }))
mock.module("@/lib/cms.config", { namedExports: { getCmsClient } })
const getPaginatedActions = mock.fn(async (..._args: unknown[]) => ({ docs: [] }))
const getBlogPosts = mock.fn(async (..._args: unknown[]) => ({ docs: [] }))
mock.module("@/lib/cms", { namedExports: { getPaginatedActions, getBlogPosts, BLOG_PAGE_SIZE: 12 } })

const { POST: contact } = await import("@/app/api/contact/route")
const { POST: application } = await import("@/app/api/job-applications/[slug]/route")
const { POST: importAction } = await import("@/app/api/actions/import/route")
const { GET: actions } = await import("@/app/api/actions/route")
const { GET: blog } = await import("@/app/api/blog/route")

function request(body: unknown, address: string, prefix = "192.0.2.1") {
    return new Request("https://example.com/api", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": `${prefix}, ${address}` },
        body: JSON.stringify(body),
    })
}

const validForm = { name: "Alice", email: "alice@example.com", acceptTerms: true, message: "Hello", text: "Application" }
const forms = [
    { name: "contact", handler: contact },
    { name: "application", handler: (req: Request) => application(req, { params: Promise.resolve({ slug: "engineer" }) }) },
]

for (const [index, route] of forms.entries()) {
    test(`${route.name} cannot bypass the rate limit by changing the left XFF entry`, async (t) => {
        setEnv(t, "CRATER_RATE_LIMIT_TRUSTED_PROXY_HOPS", "1")
        setEnv(t, "CONTACT_RATE_LIMIT_MAX", "1")
        setEnv(t, "JOBS_RATE_LIMIT_MAX", "1")
        const address = `198.51.100.${index + 1}`
        const before = sendEmail.mock.callCount()
        assert.equal((await route.handler(request(validForm, address))).status, 200)
        const rejected = await route.handler(request(validForm, address, "192.0.2.99"))
        assert.equal(rejected.status, 429)
        assert.ok(Number(rejected.headers.get("retry-after")) > 0)
        assert.equal(sendEmail.mock.callCount(), before + 1)
        assert.equal((await route.handler(request(validForm, `198.51.100.${index + 11}`))).status, 200)
    })

    test(`${route.name} rejects invalid submissions before accessing Payload`, async () => {
        const before = getCmsClient.mock.callCount()
        const withoutTerms = { name: validForm.name, email: validForm.email, message: validForm.message, text: validForm.text }
        // Only a real `true` counts as consent; anything else is rejected before Payload or email is touched.
        const invalidBodies = [null, {}, { ...validForm, email: "invalid" }, withoutTerms, { ...validForm, acceptTerms: false }, { ...validForm, acceptTerms: "true" }, { ...validForm, acceptTerms: 1 }]
        for (const [offset, body] of invalidBodies.entries()) {
            assert.equal((await route.handler(request(body, `203.0.113.${index * 10 + offset + 1}`))).status, 400)
        }
        assert.equal(getCmsClient.mock.callCount(), before)
    })
}

test("applications are sent to the contact inbox with the applicant as reply-to", async (t) => {
    setEnv(t, "CONTACT_FROM_EMAIL", "no-reply@example.com")
    setEnv(t, "CONTACT_TO_EMAIL", "contact@example.com")
    const before = sendEmail.mock.callCount()
    const response = await application(request(validForm, "203.0.113.80"), { params: Promise.resolve({ slug: "engineer" }) })
    assert.equal(response.status, 200)
    assert.equal(sendEmail.mock.callCount(), before + 1)
    const message = sendEmail.mock.calls.at(-1)?.arguments[0]
    assert.equal(message?.to, "contact@example.com")
    assert.equal(message?.replyTo, validForm.email)
})

test("application rejects invalid slugs before accessing Payload", async () => {
    const before = getCmsClient.mock.callCount()
    for (const slug of ["", "bad\r\nslug", "x".repeat(201)]) {
        assert.equal((await application(request(validForm, "203.0.113.50"), { params: Promise.resolve({ slug }) })).status, 400)
    }
    assert.equal(getCmsClient.mock.callCount(), before)
})

const secret = "test-import-secret"
function jwt(payload: object = {}, algorithm = "HS256", signingSecret = secret) {
    const header = Buffer.from(JSON.stringify({ alg: algorithm, typ: "JWT" })).toString("base64url")
    const data = Buffer.from(JSON.stringify(payload)).toString("base64url")
    return `${header}.${data}.${createHmac("sha256", signingSecret).update(`${header}.${data}`).digest("base64url")}`
}
function importRequest(token?: string, body = "{}") {
    return new Request("https://example.com/api/actions/import", {
        method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body,
    })
}

test("import refuses missing, malformed, forged, expired and premature credentials before CMS access", async (t) => {
    setEnv(t, "ACTIONS_IMPORT_SECRET", secret)
    setEnv(t, "NODE_ENV", "production")
    const before = getCmsClient.mock.callCount()
    const now = Math.floor(Date.now() / 1000)
    for (const token of [undefined, secret, "invalid", jwt({}, "none"), jwt({}, "HS256", "wrong-secret"), jwt({ exp: now - 60 }), jwt({ nbf: now + 3600 })]) {
        assert.equal((await importAction(importRequest(token))).status, 401)
    }
    setEnv(t, "ACTIONS_IMPORT_SECRET", "")
    assert.equal((await importAction(importRequest(jwt()))).status, 401)
    assert.equal(getCmsClient.mock.callCount(), before)
})

test("authenticated import validates JSON, identifier and name before CMS access", async (t) => {
    setEnv(t, "ACTIONS_IMPORT_SECRET", secret)
    const before = getCmsClient.mock.callCount()
    for (const [body, error] of [
        ["{", "Missing module JSON."],
        ["null", "Missing module JSON."],
        ["[]", "Module identifier is required."],
        ["{}", "Module identifier is required."],
        [JSON.stringify({ identifier: 123 }), "Module identifier is required."],
        [JSON.stringify({ identifier: "test" }), "Module name is required."],
    ]) {
        const response = await importAction(importRequest(jwt(), body))
        assert.equal(response.status, 400)
        assert.deepEqual(await response.json(), { error })
    }
    assert.equal(getCmsClient.mock.callCount(), before)
})

test("authenticated import updates an existing action using its uploaded module", async (t) => {
    setEnv(t, "ACTIONS_IMPORT_SECRET", secret)
    const module = { identifier: "test", name: [{ code: "en", content: "Test" }] }
    const response = await importAction(importRequest(jwt(), JSON.stringify(module)))
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { id: 1, identifier: "test", mediaId: 2, status: "updated" })
    const [identifier, metadata, bytes] = importModule.mock.calls.at(-1)!.arguments
    assert.equal(identifier, "test")
    assert.equal((metadata as { title: string }).title, "Test")
    assert.deepEqual(JSON.parse(bytes.toString()), module)
})

for (const route of [{ name: "actions", handler: actions, query: getPaginatedActions }, { name: "blog", handler: blog, query: getBlogPosts }]) {
    test(`${route.name} rejects invalid locale and pagination before querying CMS`, async () => {
        const before = route.query.mock.callCount()
        for (const query of ["", "locale=xx", "locale=en&page=0", "locale=en&page=1.5", "locale=en&limit=51", "locale=en&limit=nope"]) {
            assert.equal((await route.handler(new NextRequest(`https://example.com/api?${query}`))).status, 400)
        }
        assert.equal(route.query.mock.callCount(), before)
    })
    test(`${route.name} forwards valid pagination and returns CMS results`, async () => {
        const response = await route.handler(new NextRequest("https://example.com/api?locale=en&page=2&limit=10"))
        assert.equal(response.status, 200)
        assert.deepEqual(await response.json(), { docs: [] })
        assert.equal(route.query.mock.calls.at(-1)?.arguments[0], "en")
        assert.equal((route.query.mock.calls.at(-1)?.arguments[1] as { page: number }).page, 2)
    })
}

test("blog rejects malformed category slugs before querying CMS", async () => {
    const before = getBlogPosts.mock.callCount()
    for (const category of ["", "-news", "news%20posts", "news%2Fsecurity", "x".repeat(101)]) {
        assert.equal((await blog(new NextRequest(`https://example.com/api?locale=en&category=${category}`))).status, 400)
    }
    assert.equal(getBlogPosts.mock.callCount(), before)
})

test("blog forwards the category filter and defaults to the shared page size", async () => {
    assert.equal((await blog(new NextRequest("https://example.com/api?locale=de&category=security"))).status, 200)
    assert.deepEqual(getBlogPosts.mock.calls.at(-1)?.arguments, ["de", { page: 1, limit: 12, category: "security" }])

    assert.equal((await blog(new NextRequest("https://example.com/api?locale=en&page=2"))).status, 200)
    assert.deepEqual(getBlogPosts.mock.calls.at(-1)?.arguments, ["en", { page: 2, limit: 12, category: null }])
})

test("actions rejects invalid filters and excessive search text before querying CMS", async () => {
    const before = getPaginatedActions.mock.callCount()
    for (const query of ["tag=unknown", "sort=unknown", `search=${"x".repeat(257)}`]) {
        assert.equal((await actions(new NextRequest(`https://example.com/api?locale=en&${query}`))).status, 400)
    }
    assert.equal(getPaginatedActions.mock.callCount(), before)
})
