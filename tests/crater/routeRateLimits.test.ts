import assert from "node:assert/strict"
import test from "node:test"
import { GET as listCustomers, PATCH as updateCustomer, POST as createCustomer } from "../../src/app/api/crater/customer/route"
import { POST as createPaymentMethodSetup } from "../../src/app/api/crater/customer/payment-method-setup/route"
import { GET as listPaymentMethods } from "../../src/app/api/crater/customer/payment-methods/route"
import { GET as loadLicenseDashboard } from "../../src/app/api/crater/licenses/route"
import { GET as openLicenseAccess } from "../../src/app/api/crater/licenses/access/route"
import { POST as exportLicense } from "../../src/app/api/crater/licenses/export/route"
import { GET as previewInvoice } from "../../src/app/api/crater/invoices/preview/route"
import { PATCH as updateSubscription } from "../../src/app/api/crater/subscriptions/route"
import { POST as cancelSubscription } from "../../src/app/api/crater/subscriptions/cancel/route"
import { POST as previewSubscription } from "../../src/app/api/crater/subscriptions/preview/route"
import { POST as resumeSubscription } from "../../src/app/api/crater/subscriptions/resume/route"
import { POST as requestExtraordinaryTermination } from "../../src/app/api/crater/subscriptions/extraordinary-termination/route"
import { withGraphQLServer } from "../helpers/graphqlTestServer"

type RouteHandler = (request: Request) => Promise<Response>

// Each first request is refused with 400 before Crater is reached, so no GraphQL server is needed.
const limitedRoutes: Array<{ name: string; envPrefix: string; handler: RouteHandler; method: string; path: string }> = [
    { name: "customer creation", envPrefix: "CRATER_CUSTOMER", handler: createCustomer, method: "POST", path: "/api/crater/customer" },
    { name: "customer update", envPrefix: "CRATER_CUSTOMER", handler: updateCustomer, method: "PATCH", path: "/api/crater/customer" },
    { name: "subscription update", envPrefix: "CRATER_SUBSCRIPTION", handler: updateSubscription, method: "PATCH", path: "/api/crater/subscriptions" },
    { name: "subscription cancellation", envPrefix: "CRATER_SUBSCRIPTION", handler: cancelSubscription, method: "POST", path: "/api/crater/subscriptions/cancel" },
    { name: "subscription resumption", envPrefix: "CRATER_SUBSCRIPTION", handler: resumeSubscription, method: "POST", path: "/api/crater/subscriptions/resume" },
    { name: "extraordinary termination", envPrefix: "CRATER_SUBSCRIPTION", handler: requestExtraordinaryTermination, method: "POST", path: "/api/crater/subscriptions/extraordinary-termination" },
    { name: "subscription preview", envPrefix: "CRATER_SUBSCRIPTION_PREVIEW", handler: previewSubscription, method: "POST", path: "/api/crater/subscriptions/preview" },
    { name: "invoice preview", envPrefix: "CRATER_INVOICE_PREVIEW", handler: previewInvoice, method: "GET", path: "/api/crater/invoices/preview" },
    { name: "license dashboard", envPrefix: "CRATER_DASHBOARD", handler: loadLicenseDashboard, method: "GET", path: "/api/crater/licenses?view=unknown" },
    { name: "customer payment methods", envPrefix: "CRATER_DASHBOARD", handler: listPaymentMethods, method: "GET", path: "/api/crater/customer/payment-methods" },
    { name: "license export", envPrefix: "CRATER_DASHBOARD", handler: exportLicense, method: "POST", path: "/api/crater/licenses/export" },
]

function withRateLimitEnvironment(envPrefix: string, run: () => Promise<void>) {
    const values: Record<string, string> = {
        [`${envPrefix}_RATE_LIMIT_MAX`]: "1",
        [`${envPrefix}_RATE_LIMIT_WINDOW_SECONDS`]: "90",
        CRATER_RATE_LIMIT_TRUSTED_PROXY_HOPS: "1",
    }
    const previous = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]))
    Object.assign(process.env, values)
    const originalWarn = console.warn
    console.warn = () => {}

    return run().finally(() => {
        console.warn = originalWarn
        for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete process.env[key]
            else process.env[key] = value
        }
    })
}

let addressCounter = 0
function nextAddress() {
    addressCounter += 1
    return `198.51.100.${addressCounter}`
}

function routeRequest(route: (typeof limitedRoutes)[number], { address, sessionToken }: { address: string; sessionToken?: string }) {
    return new Request(`https://example.com${route.path}`, {
        method: route.method,
        headers: {
            ...(sessionToken ? { authorization: `Session ${sessionToken}` } : {}),
            "content-type": "application/json",
            "x-forwarded-for": address,
        },
        ...(route.method === "GET" ? {} : { body: JSON.stringify({}) }),
    })
}

for (const route of limitedRoutes) {
    test(`${route.name} is limited per address and per session`, async () => {
        await withRateLimitEnvironment(route.envPrefix, async () => {
            const sessionToken = `route-limit-${route.name.replaceAll(" ", "-")}`
            const address = nextAddress()

            // A request without a session is refused before it can consume the budget.
            assert.equal((await route.handler(routeRequest(route, { address }))).status, 403)

            assert.equal((await route.handler(routeRequest(route, { address, sessionToken }))).status, 400)

            const sameAddress = await route.handler(routeRequest(route, { address, sessionToken: `${sessionToken}-other` }))
            assert.equal(sameAddress.status, 429)
            assert.equal(sameAddress.headers.get("retry-after"), "90")

            // A new address does not reset the budget of a session that already used it.
            assert.equal((await route.handler(routeRequest(route, { address: nextAddress(), sessionToken }))).status, 429)

            assert.equal((await route.handler(routeRequest(route, { address: nextAddress(), sessionToken: `${sessionToken}-fresh` }))).status, 400)
        })
    })
}

// The setup takes no input Crater could refuse up front (it resolves the user's customer), so its first request reaches
// Crater and the budget is checked on the requests after it.
test("payment method setup is limited per address and per session", async () => {
    const route = { method: "POST", path: "/api/crater/customer/payment-method-setup" } as (typeof limitedRoutes)[number]
    const setupCreated = { data: { customerPaymentMethodSetupCreate: { errors: [], session: { clientSecret: "seti_secret" } } } }
    await withRateLimitEnvironment("CRATER_PAYMENT_METHOD_SETUP", async () => {
        await withGraphQLServer([setupCreated, setupCreated], async (server) => {
            const sessionToken = "route-limit-payment-method-setup"
            const address = nextAddress()

            assert.equal((await createPaymentMethodSetup(routeRequest(route, { address }))).status, 403)
            assert.equal((await createPaymentMethodSetup(routeRequest(route, { address, sessionToken }))).status, 201)

            const sameAddress = await createPaymentMethodSetup(routeRequest(route, { address, sessionToken: `${sessionToken}-other` }))
            assert.equal(sameAddress.status, 429)
            assert.equal(sameAddress.headers.get("retry-after"), "90")
            assert.equal((await createPaymentMethodSetup(routeRequest(route, { address: nextAddress(), sessionToken }))).status, 429)

            assert.equal((await createPaymentMethodSetup(routeRequest(route, { address: nextAddress(), sessionToken: `${sessionToken}-fresh` }))).status, 201)
            assert.equal(server.requests.length, 2)
        })
    })
})

// The customer list takes no input either, so its first request reaches Crater; a session without a user answers 401.
test("customer list is limited per address and per session", async () => {
    const route = { method: "GET", path: "/api/crater/customer" } as (typeof limitedRoutes)[number]
    const noUser = { data: { currentUser: null } }
    await withRateLimitEnvironment("CRATER_DASHBOARD", async () => {
        await withGraphQLServer([noUser, noUser], async (server) => {
            const sessionToken = "route-limit-customer-list"
            const address = nextAddress()

            assert.equal((await listCustomers(routeRequest(route, { address }))).status, 403)
            assert.equal((await listCustomers(routeRequest(route, { address, sessionToken }))).status, 401)

            const sameAddress = await listCustomers(routeRequest(route, { address, sessionToken: `${sessionToken}-other` }))
            assert.equal(sameAddress.status, 429)
            assert.equal(sameAddress.headers.get("retry-after"), "90")
            assert.equal((await listCustomers(routeRequest(route, { address: nextAddress(), sessionToken }))).status, 429)

            assert.equal((await listCustomers(routeRequest(route, { address: nextAddress(), sessionToken: `${sessionToken}-fresh` }))).status, 401)
            assert.equal(server.requests.length, 2)
        })
    })
})

// The access route redirects to the login without a session; a malformed snapshot id is refused before any Crater lookup.
test("license access links are limited per address and per session before the snapshot lookup", async () => {
    const route = { method: "GET", path: "/api/crater/licenses/access?locale=en&customerId=invalid&licenseId=invalid" } as (typeof limitedRoutes)[number]
    await withRateLimitEnvironment("CRATER_DASHBOARD", async () => {
        const sessionToken = "route-limit-license-access"
        const address = nextAddress()

        // Without a session the request is sent to the login and does not consume the budget.
        assert.equal((await openLicenseAccess(routeRequest(route, { address }))).status, 307)
        assert.equal((await openLicenseAccess(routeRequest(route, { address, sessionToken }))).status, 400)

        const sameAddress = await openLicenseAccess(routeRequest(route, { address, sessionToken: `${sessionToken}-other` }))
        assert.equal(sameAddress.status, 429)
        assert.equal(sameAddress.headers.get("retry-after"), "90")
        assert.equal((await openLicenseAccess(routeRequest(route, { address: nextAddress(), sessionToken }))).status, 429)

        assert.equal((await openLicenseAccess(routeRequest(route, { address: nextAddress(), sessionToken: `${sessionToken}-fresh` }))).status, 400)
    })
})
