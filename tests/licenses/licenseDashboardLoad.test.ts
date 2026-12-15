import assert from "node:assert/strict"
import test, { mock } from "node:test"
import type { DocumentNode } from "@apollo/client"

type QueryOptions = { query: DocumentNode; variables?: Record<string, unknown> }
type QueryHandler = (operationName: string, options: QueryOptions) => Promise<{ data: unknown }>

let handleQuery: QueryHandler = async () => {
    throw new Error("No query handler configured.")
}
const startedOperations: string[] = []

function operationNameOf(document: DocumentNode) {
    for (const definition of document.definitions) {
        if (definition.kind === "OperationDefinition" && definition.name) return definition.name.value
    }
    throw new Error("Query has no operation name.")
}

mock.module("@/lib/apolloClient", {
    namedExports: {
        createApolloClient: () => ({
            query: (options: QueryOptions) => {
                const operationName = operationNameOf(options.query)
                startedOperations.push(operationName)
                return handleQuery(operationName, options)
            },
        }),
    },
})

const { loadLicenseDashboardData } = await import("../../src/lib/licenses/dashboard.server")

const CUSTOMER_ID = "gid://crater/Customer/1"
const OTHER_CUSTOMER_ID = "gid://crater/Customer/2"
const SUBSCRIPTION_ID = "gid://crater/Subscription/9"
const EMPTY_PAGE = { endCursor: null, hasNextPage: false }

const navigationData = { currentUser: { customer: { id: CUSTOMER_ID, subscriptions: { edges: [], pageInfo: EMPTY_PAGE } } } }
const viewData = { currentUser: { customer: { id: CUSTOMER_ID, subscriptions: { nodes: [], pageInfo: EMPTY_PAGE, count: 0 } } } }

function dashboardUrl(params: Record<string, string> = {}) {
    return new URL(`https://code0.example/api/crater/licenses?${new URLSearchParams(params)}`)
}

test.beforeEach(() => {
    startedOperations.length = 0
})

test("requests the sidebar and the view from Crater at the same time", async () => {
    const pending: Array<() => void> = []
    handleQuery = (operationName) =>
        new Promise((resolve) => {
            pending.push(() => resolve({ data: operationName === "CustomerNavigationPage" ? navigationData : viewData }))
        })

    const load = loadLicenseDashboardData(dashboardUrl(), "session-token")
    await new Promise((resolve) => setImmediate(resolve))

    assert.deepEqual([...startedOperations].sort(), ["CustomerNavigationPage", "LicenseDashboard"])
    for (const resolve of pending) resolve()

    const result = await load
    assert.equal(result.status, 200)
    assert.ok("data" in result)
    assert.deepEqual(result.data.navigationLicenses, [])
    assert.equal(result.data.customers[0]?.id, CUSTOMER_ID)
})

test("skips the sidebar lookup when navigation is not requested", async () => {
    handleQuery = async () => ({ data: viewData })

    const result = await loadLicenseDashboardData(dashboardUrl({ view: "customer", customerId: CUSTOMER_ID, includeNavigation: "false" }), "session-token")

    assert.equal(result.status, 200)
    assert.deepEqual(startedOperations, ["LicenseCustomerDetail"])
    assert.ok("data" in result)
    assert.equal("navigationLicenses" in result.data, false)
})

for (const [view, operation] of [["customer", "LicenseCustomerDetail"], ["license", "LicenseDetailSubscription"]]) {
    test(`${view} starts both queries together and rejects a different navigation customer`, async () => {
        const navigation = Promise.withResolvers<{ data: unknown }>()
        handleQuery = async (name) => name === "CustomerNavigationPage" ? navigation.promise : { data: viewData }

        const load = loadLicenseDashboardData(dashboardUrl({ view, customerId: CUSTOMER_ID, licenseId: SUBSCRIPTION_ID }), "session-token")
        assert.deepEqual(startedOperations, ["CustomerNavigationPage", operation])
        navigation.resolve({ data: { currentUser: { customer: { id: OTHER_CUSTOMER_ID } } } })
        assert.deepEqual(await load, { error: "The requested customer was not found.", status: 404 })
    })
}

test("license detail checks the customer even without navigation", async () => {
    handleQuery = async () => ({ data: { ...viewData, subscription: { id: SUBSCRIPTION_ID } } })
    const result = await loadLicenseDashboardData(dashboardUrl({ view: "license", customerId: OTHER_CUSTOMER_ID, licenseId: SUBSCRIPTION_ID, includeNavigation: "false" }), "session-token")
    assert.equal(result.status, 404)
    assert.deepEqual(startedOperations, ["LicenseDetailSubscription"])
})

test("reports a missing Crater user on the license detail", async () => {
    handleQuery = async () => ({ data: { currentUser: null, subscription: null } })
    const result = await loadLicenseDashboardData(dashboardUrl({ view: "license", customerId: CUSTOMER_ID, licenseId: SUBSCRIPTION_ID }), "session-token")
    assert.equal(result.status, 401)
})

test("still fails when the view lookup fails for an accessible customer", async () => {
    handleQuery = async (operationName) => {
        if (operationName === "CustomerNavigationPage") return { data: navigationData }
        throw new Error("Crater view lookup failed.")
    }

    await assert.rejects(loadLicenseDashboardData(dashboardUrl({ view: "customer", customerId: CUSTOMER_ID }), "session-token"), /Crater view lookup failed/)
})

test("propagates a failing sidebar lookup", async () => {
    handleQuery = async (operationName) => {
        if (operationName === "CustomerNavigationPage") throw new Error("Crater navigation lookup failed.")
        return { data: viewData }
    }

    await assert.rejects(loadLicenseDashboardData(dashboardUrl(), "session-token"), /Crater navigation lookup failed/)
})
