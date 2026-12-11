import assert from "node:assert/strict"
import test, { afterEach } from "node:test"
import { registerHooks } from "node:module"
import { createGraphQLTestServer } from "./helpers/graphqlTestServer"

// Next resolves this marker internally; Node's test runner needs the equivalent server-side stub.
const serverOnlyHook = registerHooks({
    resolve(specifier, context, nextResolve) {
        return nextResolve(specifier === "server-only" ? "next/dist/compiled/server-only/empty.js" : specifier, context)
    },
})
const { getCaptchaProvider } = await import("../src/lib/sagittarius/captchaProvider.server")
serverOnlyHook.deregister()

const previousUrl = process.env.SAGITTARIUS_GRAPHQL_URL
const originalConsoleError = console.error

afterEach(() => {
    console.error = originalConsoleError
    if (previousUrl === undefined) delete process.env.SAGITTARIUS_GRAPHQL_URL
    else process.env.SAGITTARIUS_GRAPHQL_URL = previousUrl
})

async function withSagittarius(responses: unknown[], run: (server: Awaited<ReturnType<typeof createGraphQLTestServer>>) => Promise<void>) {
    const server = await createGraphQLTestServer(responses)
    process.env.SAGITTARIUS_GRAPHQL_URL = server.url
    try {
        await run(server)
    } finally {
        await server.close()
    }
}

const turnstile = {
    __typename: "CaptchaProviderBasic",
    enabled: true,
    cloudflareTurnstile: { __typename: "CaptchaProviderBasicTypeCloudflareTurnstileBasic", sitekey: "1x00000000000000000000AA" },
}

test("without SAGITTARIUS_GRAPHQL_URL no captcha is configured and Sagittarius is not asked", async () => {
    delete process.env.SAGITTARIUS_GRAPHQL_URL
    assert.equal(await getCaptchaProvider(), null)
})

test("an enabled provider is read anonymously from the public application query", async () => {
    await withSagittarius([{ data: { application: { captchaProvider: turnstile } } }], async (server) => {
        assert.deepEqual(await getCaptchaProvider(), turnstile)
        assert.equal(server.requests[0].authorization, undefined)
        assert.equal(server.requests[0].body.operationName, "ApplicationCaptchaProvider")
        assert.match(server.requests[0].body.query ?? "", /captchaProvider\s*\{[^]*enabled[^]*cloudflareTurnstile\s*\{[^]*sitekey/)
    })
})

test("a disabled provider or an unreadable Sagittarius leaves the form without captcha", async () => {
    const logged: unknown[][] = []
    console.error = (...args: unknown[]) => logged.push(args)

    await withSagittarius(
        [{ data: { application: { captchaProvider: { ...turnstile, enabled: false } } } }, { errors: [{ message: "boom" }] }, { data: { application: null } }],
        async () => {
            assert.equal(await getCaptchaProvider(), null)
            assert.equal(await getCaptchaProvider(), null)
            assert.equal(await getCaptchaProvider(), null)
        }
    )
    assert.deepEqual(logged, [["Sagittarius captcha provider error:", "Sagittarius returned GraphQL errors."]])
})
