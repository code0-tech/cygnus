import assert from "node:assert/strict"
import test from "node:test"
import { registerHooks } from "node:module"
import { GET as getLicenseDashboard } from "../../src/app/api/crater/licenses/route"
import { GET as selectLicenseNamespace } from "../../src/app/api/crater/licenses/namespace/callback/route"
import { withGraphQLServer } from "../helpers/graphqlTestServer"

const sessionHeaders = {
    authorization: "Session c_ust_example",
    "content-type": "application/json",
}

const previousServerUrl = process.env.SERVER_URL
const previousSculptorLoginUrl = process.env.SCULPTOR_LOGIN_URL
const previousSculptorUrl = process.env.SCULPTOR_URL
test.before(() => {
    process.env.SERVER_URL = "https://code0.example"
    process.env.SCULPTOR_LOGIN_URL = "https://app.example/login"
    process.env.SCULPTOR_URL = "https://app.example"
})
test.after(() => {
    if (previousSculptorUrl === undefined) delete process.env.SCULPTOR_URL
    else process.env.SCULPTOR_URL = previousSculptorUrl
    if (previousServerUrl === undefined) delete process.env.SERVER_URL
    else process.env.SERVER_URL = previousServerUrl
    if (previousSculptorLoginUrl === undefined) delete process.env.SCULPTOR_LOGIN_URL
    else process.env.SCULPTOR_LOGIN_URL = previousSculptorLoginUrl
})

const serverOnlyHook = registerHooks({
    resolve(specifier, context, nextResolve) {
        return nextResolve(specifier === "server-only" ? "next/dist/compiled/server-only/empty.js" : specifier, context)
    },
})
const { GET: accessLicenseDashboard } = await import("../../src/app/api/crater/licenses/access/route")
serverOnlyHook.deregister()

const LOGIN_STATE = "s".repeat(43)

// Callbacks only accept a login whose state matches the cookie set by /api/crater/auth/start.
function startedLoginCallback(url: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers)
    headers.set("cookie", `crater_login_state=${LOGIN_STATE}`)
    return new Request(`${url}&state=${LOGIN_STATE}`, { ...init, headers })
}

test("license dashboard access redirects without exposing the persisted session", async () => {
    const response = await accessLicenseDashboard(
        new Request("https://0.0.0.0:3000/api/crater/licenses/access?locale=de", {
            headers: { cookie: "crater_session=persisted-token" },
        })
    )

    assert.equal(response.status, 307)
    assert.equal(response.headers.get("location"), "https://code0.example/de/licenses")
    assert.equal(response.headers.get("cache-control"), "no-store")
})

test("license dashboard access restores the requested license detail path", async () => {
    const returnPath = "/en/licenses/customer/35/license/3"
    const response = await accessLicenseDashboard(
        new Request(`https://0.0.0.0:3000/api/crater/licenses/access?locale=en&returnPath=${encodeURIComponent(returnPath)}`, {
            headers: { cookie: "crater_session=persisted-token" },
        })
    )

    assert.equal(response.status, 307)
    assert.equal(response.headers.get("location"), `https://code0.example${returnPath}`)
})

test("license dashboard access rejects return paths outside the localized dashboard", async () => {
    for (const returnPath of ["https://evil.example/phishing", "//evil.example/en/licenses", "//0.0.0.0:3000/en/licenses", "/en/checkout"]) {
        const response = await accessLicenseDashboard(
            new Request(`https://0.0.0.0:3000/api/crater/licenses/access?locale=en&returnPath=${encodeURIComponent(returnPath)}`, {
                headers: { cookie: "crater_session=persisted-token" },
            })
        )

        assert.equal(response.status, 307)
        assert.equal(response.headers.get("location"), "https://code0.example/en/licenses")
    }
})

test("license dashboard access removes token parameters from its return path", async () => {
    const returnPath = "/en/licenses?token=must-not-survive&view=all"
    const response = await accessLicenseDashboard(
        new Request(`https://0.0.0.0:3000/api/crater/licenses/access?locale=en&returnPath=${encodeURIComponent(returnPath)}`, {
            headers: { cookie: "crater_session=persisted-token" },
        })
    )

    assert.equal(response.status, 307)
    assert.equal(response.headers.get("location"), "https://code0.example/en/licenses?view=all")
})

test("license access without a session starts the Sculptor login and returns to the same request", async () => {
    const query = new URLSearchParams({ locale: "de", customerId: "gid://crater/Customer/3", licenseId: "gid://crater/License/7", token: "must-not-survive" })
    const response = await accessLicenseDashboard(new Request(`https://0.0.0.0:3000/api/crater/licenses/access?${query}`))

    assert.equal(response.status, 307)
    assert.equal(response.headers.get("cache-control"), "no-store")
    const location = new URL(response.headers.get("location") ?? "")
    assert.equal(`${location.origin}${location.pathname}`, "https://code0.example/api/crater/auth/start")
    assert.equal(location.searchParams.get("flow"), "licenses")
    assert.equal(
        location.searchParams.get("returnPath"),
        `/api/crater/licenses/access?${new URLSearchParams({ locale: "de", customerId: "gid://crater/Customer/3", licenseId: "gid://crater/License/7" })}`
    )
})

test("license access never exchanges tokens from links, even with a login-state cookie", async () => {
    await withGraphQLServer([], async (server) => {
        for (const cookie of ["", "crater_session=", `crater_login_state=${LOGIN_STATE}`, "crater_session=victim-session"]) {
            const response = await accessLicenseDashboard(new Request(
                `https://code0.example/api/crater/licenses/access?locale=en&token=attacker-token&state=${LOGIN_STATE}`,
                { headers: { cookie } }
            ))
            assert.equal(response.status, 307)
            const location = new URL(response.headers.get("location")!)
            assert.doesNotMatch(location.toString(), /attacker-token/)
            const cookies = response.headers.getSetCookie()
            assert.ok(cookies.every((value) => /Max-Age=0/i.test(value)), "Must not set an authenticated session")
            if (cookie === "crater_session=victim-session") {
                assert.equal(location.pathname, "/en/licenses")
                assert.equal(cookies.length, 0)
            } else {
                assert.equal(location.pathname, "/api/crater/auth/start")
                assert.equal(location.searchParams.get("flow"), "licenses")
            }
        }
        assert.equal(server.requests.length, 0)
    })
})

const subscriptionCustomer = {
    data: {
        currentUser: {
            customer: { id: "gid://crater/Customer/3", subscriptions: { nodes: [{ id: "gid://crater/Subscription/666" }], pageInfo: { hasNextPage: false } } },
        },
    },
}
const noCustomers = { data: { currentUser: { customer: null } } }
const linkHeaders: Array<Record<string, string>> = [
    {},
    { referer: "https://attacker.example/" },
    { referer: "https://app.example/", "sec-fetch-site": "same-site" },
    { referer: "https://app.example/redirect?cancelUrl=attacker-controlled", "sec-fetch-site": "cross-site" },
    { referer: "https://app.example/login", "sec-fetch-site": "none" },
]

test("link tokens always require the state login flow regardless of Sculptor referrer", async () => {
    await withGraphQLServer([], async (server) => {
        for (const headers of linkHeaders) {
            for (const target of ["", "&subscriptionId=666&action=upgrade"]) {
                const response = await accessLicenseDashboard(new Request(
                    `https://code0.example/api/crater/licenses/access?locale=en&token=attacker-token${target}`, { headers }
                ))
                assert.equal(response.status, 307)
                const location = new URL(response.headers.get("location")!)
                assert.equal(location.pathname, "/api/crater/auth/start")
                assert.equal(location.searchParams.get("returnPath"), `/api/crater/licenses/access?locale=en${target}`)
                assert.doesNotMatch(location.toString(), /attacker-token/)
                assert.deepEqual(response.headers.getSetCookie(), [])
            }
        }
        assert.equal(server.requests.length, 0)
    })
})

test("a link token never replaces or revokes an existing session, including with a Sculptor referrer", async () => {
    for (const headers of linkHeaders) {
        await withGraphQLServer([noCustomers], async (server) => {
            const response = await accessLicenseDashboard(new Request(
                "https://code0.example/api/crater/licenses/access?locale=en&subscriptionId=666&token=attacker-token",
                { headers: { ...headers, cookie: "crater_session=victim-session" } }
            ))
            const location = new URL(response.headers.get("location")!)
            assert.equal(location.pathname, "/api/crater/auth/start")
            assert.equal(location.searchParams.get("returnPath"), "/api/crater/licenses/access?locale=en&subscriptionId=666&sessionSwitch=1")
            assert.deepEqual(response.headers.getSetCookie(), [])
            assert.deepEqual(server.requests.map(request => [request.body.operationName, request.authorization]), [
                ["LicenseSubscriptionCustomer", "Session victim-session"],
            ])
        })
    }
})

test("a failed subscription lookup after reauthentication does not loop", async () => {
    await withGraphQLServer([noCustomers], async (server) => {
        const response = await accessLicenseDashboard(new Request(
            "https://code0.example/api/crater/licenses/access?locale=en&subscriptionId=666&sessionSwitch=1",
            { headers: { cookie: "crater_session=victim-session" } }
        ))
        assert.equal(response.headers.get("location"), "https://code0.example/en/licenses")
        assert.deepEqual(response.headers.getSetCookie(), [])
        assert.equal(server.requests.length, 1)
    })
})

test("an expired session starts a fresh login without exchanging the link token", async () => {
    await withGraphQLServer([{ data: { currentUser: null } }], async (server) => {
        const response = await accessLicenseDashboard(new Request(
            "https://code0.example/api/crater/licenses/access?locale=en&subscriptionId=666&action=upgrade&token=attacker-token",
            { headers: { referer: "https://app.example/", cookie: "crater_session=expired-session" } }
        ))
        assert.equal(new URL(response.headers.get("location")!).pathname, "/api/crater/auth/start")
        assert.doesNotMatch(response.headers.get("location")!, /attacker-token/)
        assert.ok(response.headers.getSetCookie().every(value => /Max-Age=0/i.test(value)))
        assert.equal(server.requests.length, 1)
        assert.equal(server.requests[0].authorization, "Session expired-session")
    })
})

test("an existing authorized session opens its subscription without exchanging the link token", async () => {
    await withGraphQLServer([subscriptionCustomer], async (server) => {
        const response = await accessLicenseDashboard(new Request(
            "https://code0.example/api/crater/licenses/access?locale=en&subscriptionId=666&action=upgrade&token=attacker-token",
            { headers: { referer: "https://app.example/", cookie: "crater_session=victim-session" } }
        ))
        assert.match(new URL(response.headers.get("location")!).pathname, /^\/en\/licenses\//)
        assert.doesNotMatch(response.headers.get("location")!, /attacker-token/)
        assert.deepEqual(response.headers.getSetCookie(), [])
        assert.deepEqual(server.requests.map(request => [request.body.operationName, request.authorization]), [
            ["LicenseSubscriptionCustomer", "Session victim-session"],
        ])
    })
})

test("license dashboard loads from the HttpOnly Crater session cookie", async () => {
    await withGraphQLServer([
        {
            data: {
                currentUser: {
                    customer: {
                        id: "gid://crater/Customer/7",
                        customerType: "business",
                        email: "billing@example.com",
                        name: "Example GmbH",
                        updatedAt: "2026-08-10T10:00:00Z",
                        subscriptions: {
                            count: 2,
                            edges: [
                                {
                                    cursor: "license-1",
                                    node: {
                                        id: "gid://crater/Subscription/1",
                                        status: "ACTIVE",
                                        currentLicense: { id: "gid://crater/License/1" },
                                        plan: "PRO",
                                        deploymentType: "CLOUD",
                                        namespace: { id: "namespace-1", parent: { __typename: "NamespaceOrganization", name: "Example Workspace" } },
                                        updatedAt: "2026-08-10T10:00:00Z",
                                    },
                                },
                                {
                                    cursor: "license-2",
                                    node: {
                                        id: "gid://crater/Subscription/2",
                                        status: "ACTIVE",
                                        currentLicense: { id: "gid://crater/License/2" },
                                        plan: "CUSTOM",
                                        deploymentType: "SELF_HOSTED",
                                        namespace: null,
                                        updatedAt: "2026-08-12T10:00:00Z",
                                    },
                                },
                            ],
                            pageInfo: { endCursor: "license-2", hasNextPage: false },
                        },
                    },
                },
            },
        },
        {
            data: {
                currentUser: {
                    customer: {
                        id: "gid://crater/Customer/7",
                        customerType: "business",
                        email: "billing@example.com",
                        name: "Example GmbH",
                        updatedAt: "2026-08-10T10:00:00Z",
                        subscriptions: {
                            count: 2,
                            nodes: [
                                {
                                    aiTokens: 500000000,
                                    id: "gid://crater/Subscription/1",
                                    status: "ACTIVE",
                                    currentLicense: { id: "gid://crater/License/1" },
                                    plan: "PRO",
                                    deploymentType: "CLOUD",
                                    namespace: { id: "namespace-1", parent: { __typename: "NamespaceOrganization", name: "Example Workspace" } },
                                    paymentPeriod: "YEARLY",
                                    updatedAt: "2026-08-10T10:00:00Z",
                                    workflowExecutions: 250000,
                                },
                                {
                                    aiTokens: 100000000,
                                    id: "gid://crater/Subscription/2",
                                    status: "ACTIVE",
                                    currentLicense: { id: "gid://crater/License/2" },
                                    plan: "CUSTOM",
                                    deploymentType: "SELF_HOSTED",
                                    namespace: null,
                                    paymentPeriod: "MONTHLY",
                                    updatedAt: "2026-08-12T10:00:00Z",
                                    workflowExecutions: 100000,
                                },
                            ],
                        },
                    },
                },
            },
        },
    ], async (graphQLServer) => {
        const response = await getLicenseDashboard(
            new Request("https://example.com/api/crater/licenses", {
                headers: { cookie: "crater_session=persisted-token" },
            })
        )

        assert.equal(response.status, 200)
        assert.equal(graphQLServer.requests[0].authorization, "Session persisted-token")
        // The existing cookie keeps the Max-Age it got at login instead of being rewritten without one.
        assert.deepEqual(response.headers.getSetCookie(), [])
        assert.equal(graphQLServer.requests[0].body.operationName, "CustomerNavigationPage")
        assert.equal(graphQLServer.requests[1].body.operationName, "LicenseDashboard")
        assert.doesNotMatch(graphQLServer.requests[1].body.query ?? "", /usage \{/)
        // A user manages a single customer, so the dashboard reads it directly instead of paging customers.
        assert.match(graphQLServer.requests[1].body.query ?? "", /customer \{/)
        assert.doesNotMatch(graphQLServer.requests[0].body.query ?? "", /customers/)
        assert.doesNotMatch(graphQLServer.requests[1].body.query ?? "", /customers|customerAfter/)
        assert.match(graphQLServer.requests[1].body.query ?? "", /subscriptions\(first: 5\)/)
        assert.match(graphQLServer.requests[0].body.query ?? "", /fragment LicenseDashboardNamespaceFields on Namespace/)
        assert.match(graphQLServer.requests[0].body.query ?? "", /on NamespaceOrganization/)
        assert.match(graphQLServer.requests[0].body.query ?? "", /on NamespaceUser/)
        assert.doesNotMatch(graphQLServer.requests[0].body.query ?? "", /\bnamespaceId\b/)
        assert.match(graphQLServer.requests[1].body.query ?? "", /immediateCancellationAvailable/)
        assert.match(graphQLServer.requests[1].body.query ?? "", /immediateCancellationUntil/)
        // Crater reads Subscription.paymentMethodId from Stripe, so an outage would fail the whole dashboard.
        for (const request of graphQLServer.requests) assert.doesNotMatch(request.body.query ?? "", /paymentMethodId/)
        assert.deepEqual(await response.json(), {
            customers: [
                {
                    id: "gid://crater/Customer/7",
                    customerType: "business",
                    email: "billing@example.com",
                    name: "Example GmbH",
                    updatedAt: "2026-08-10T10:00:00Z",
                    subscriptionCount: 2,
                },
            ],
            licenses: [
                {
                    aiTokens: 100000000,
                    customerId: "gid://crater/Customer/7",
                    customerName: "Example GmbH",
                    customerType: "business",
                    id: "gid://crater/Subscription/2",
                    licenseId: "gid://crater/License/2",
                    pendingUpdate: null,
                    subscriptionId: "gid://crater/Subscription/2",
                    subscriptionStatus: "ACTIVE",
                    name: "Custom",
                    deploymentType: "self_hosted", namespaceId: null, namespaceName: null,
                    paymentPeriod: "monthly",
                    plan: "custom",
                    status: "ACTIVE",
                    updatedAt: "2026-08-12T10:00:00Z",
                    workflowExecutions: 100000,
                },
                {
                    aiTokens: 500000000,
                    customerId: "gid://crater/Customer/7",
                    customerName: "Example GmbH",
                    customerType: "business",
                    id: "gid://crater/Subscription/1",
                    licenseId: "gid://crater/License/1",
                    pendingUpdate: null,
                    subscriptionId: "gid://crater/Subscription/1",
                    subscriptionStatus: "ACTIVE",
                    name: "Pro",
                    deploymentType: "cloud",
                    namespaceId: "namespace-1", namespaceName: "Example Workspace",
                    paymentPeriod: "yearly",
                    plan: "pro",
                    status: "ACTIVE",
                    updatedAt: "2026-08-10T10:00:00Z",
                    workflowExecutions: 250000,
                },
            ],
            navigationLicenses: [
                {
                    customerId: "gid://crater/Customer/7",
                    customerName: "Example GmbH",
                    customerType: "business",
                    id: "gid://crater/Subscription/2",
                    licenseId: "gid://crater/License/2",
                    pendingUpdate: null,
                    subscriptionId: "gid://crater/Subscription/2",
                    subscriptionStatus: "ACTIVE",
                    name: "Custom",
                    deploymentType: "self_hosted", namespaceId: null, namespaceName: null,
                    plan: "custom",
                    status: "ACTIVE",
                    updatedAt: "2026-08-12T10:00:00Z",
                },
                {
                    customerId: "gid://crater/Customer/7",
                    customerName: "Example GmbH",
                    customerType: "business",
                    id: "gid://crater/Subscription/1",
                    licenseId: "gid://crater/License/1",
                    pendingUpdate: null,
                    subscriptionId: "gid://crater/Subscription/1",
                    subscriptionStatus: "ACTIVE",
                    name: "Pro",
                    deploymentType: "cloud",
                    namespaceId: "namespace-1", namespaceName: "Example Workspace",
                    plan: "pro",
                    status: "ACTIVE",
                    updatedAt: "2026-08-10T10:00:00Z",
                },
            ],
            pagination: { customers: { endCursor: null, hasNextPage: false, totalCount: 1 } },
        })
    })
})

test("license dashboard navigation includes licenses beyond a customer's first Crater page", async () => {
    await withGraphQLServer([
        {
            data: {
                currentUser: {
                    customer: {
                        id: "gid://crater/Customer/1",
                        customerType: "personal",
                        name: "All Licenses",
                        subscriptions: {
                            count: 26,
                            edges: [
                                {
                                    cursor: "license-25",
                                    node: { id: "gid://crater/Subscription/25", plan: "PRO", updatedAt: "2026-08-10T10:00:00Z" },
                                },
                            ],
                            pageInfo: { endCursor: "license-25", hasNextPage: true },
                        },
                    },
                },
            },
        },
        {
            data: {
                currentUser: {
                    customer: {
                        id: "gid://crater/Customer/1",
                        customerType: "personal",
                        name: "All Licenses",
                        subscriptions: {
                            count: 26,
                            edges: [
                                {
                                    cursor: "license-26",
                                    node: { id: "gid://crater/Subscription/26", plan: "MAX", updatedAt: "2026-08-11T10:00:00Z" },
                                },
                            ],
                            pageInfo: { endCursor: "license-26", hasNextPage: false },
                        },
                    },
                },
            },
        },
        {
            data: {
                currentUser: {
                    customer: {
                        id: "gid://crater/Customer/1",
                        customerType: "personal",
                        name: "All Licenses",
                        subscriptions: {
                            count: 26,
                            nodes: [{ id: "gid://crater/Subscription/26", plan: "MAX", updatedAt: "2026-08-11T10:00:00Z" }],
                        },
                    },
                },
            },
        },
    ], async (graphQLServer) => {
        const response = await getLicenseDashboard(new Request("https://example.com/api/crater/licenses", { headers: sessionHeaders }))
        const body = await response.json()

        assert.equal(response.status, 200)
        assert.equal(graphQLServer.requests[0].body.operationName, "CustomerNavigationPage")
        assert.equal(graphQLServer.requests[1].body.operationName, "CustomerLicensePage")
        assert.deepEqual(graphQLServer.requests[1].body.variables, { licenseAfter: "license-25" })
        assert.equal(graphQLServer.requests[2].body.operationName, "LicenseDashboard")
        assert.deepEqual(
            body.navigationLicenses.map((license: { id: string }) => license.id),
            ["gid://crater/Subscription/26", "gid://crater/Subscription/25"]
        )
    })
})

test("license detail locates the subscription by id first and loads heavy fields for it alone", async () => {
    await withGraphQLServer([
        {
            data: {
                currentUser: {
                    customer: {
                        id: "gid://crater/Customer/8",
                        customerType: "business",
                        email: "second@example.com",
                        name: "Second",
                        subscriptions: {
                            count: 2,
                            edges: [
                                { cursor: "license-8a", node: { id: "gid://crater/Subscription/8", plan: "PRO", updatedAt: "2026-08-11T10:00:00Z" } },
                                { cursor: "license-8b", node: { id: "gid://crater/Subscription/9", plan: "CUSTOM", updatedAt: "2026-08-12T10:00:00Z" } },
                            ],
                        },
                    },
                },
            },
        },
        {
            data: {
                currentUser: {
                    customer: {
                        id: "gid://crater/Customer/8",
                        subscriptions: {
                            edges: [
                                { cursor: "license-8a", node: { id: "gid://crater/Subscription/8" } },
                                { cursor: "license-8b", node: { id: "gid://crater/Subscription/9" } },
                            ],
                            pageInfo: { endCursor: "license-8b", hasNextPage: false },
                        },
                    },
                },
            },
        },
        {
            data: {
                currentUser: {
                    customer: {
                        id: "gid://crater/Customer/8",
                        customerType: "business",
                        email: "second@example.com",
                        name: "Second",
                        subscriptions: {
                            count: 2,
                            nodes: [
                                {
                                    aiTokens: 500000000,
                                    deploymentType: "SELF_HOSTED",
                                    id: "gid://crater/Subscription/9",
                                    paymentPeriod: "MONTHLY",
                                    plan: "CUSTOM",
                                    status: "ACTIVE",
                                    updatedAt: "2026-08-12T10:00:00Z",
                                    workflowExecutions: 250000,
                                    usage: {
                                        availability: "AVAILABLE",
                                        periodStart: "2026-08-01T00:00:00Z",
                                        periodEnd: "2026-09-01T00:00:00Z",
                                        resetsAt: "2026-09-01T00:00:00Z",
                                        lastUpdatedAt: "2026-08-12T09:00:00Z",
                                        aiTokens: { used: "120000000", allowance: "500000000", remaining: "380000000", exceeded: false },
                                        workflowExecutions: { used: "0", allowance: "250000", remaining: "250000", exceeded: false },
                                    },
                                    currentLicense: {
                                        endDate: "2026-09-01T00:00:00Z",
                                        id: "gid://crater/License/9",
                                        invoices: {
                                            count: 1,
                                            nodes: [
                                                {
                                                    createdAt: "2026-08-01T00:00:00Z",
                                                    currency: "eur",
                                                    id: "gid://crater/Invoice/12",
                                                    invoiceNumber: "INV-0012",
                                                    status: "paid",
                                                    stripePdfUrl: "https://pay.stripe.com/invoice/example/pdf",
                                                    total: 13500,
                                                },
                                            ],
                                            pageInfo: { endCursor: "invoice-25", hasNextPage: false },
                                        },
                                    },
                                },
                            ],
                        },
                    },
                },
            },
        },
    ], async (graphQLServer) => {
        const response = await getLicenseDashboard(
            new Request("https://example.com/api/crater/licenses?view=license&customerId=gid%3A%2F%2Fcrater%2FCustomer%2F8&licenseId=gid%3A%2F%2Fcrater%2FSubscription%2F9&invoiceAfter=invoice-25", {
                headers: sessionHeaders,
            })
        )
        const body = await response.json()

        assert.equal(response.status, 200)
        assert.equal(graphQLServer.requests.length, 3)
        assert.equal(graphQLServer.requests[0].body.operationName, "CustomerNavigationPage")
        // Step 1 pages through ids and cursors only: no usage (Sagittarius) and no invoices.
        assert.equal(graphQLServer.requests[1].body.operationName, "InvoiceSubscriptionPosition")
        assert.deepEqual(graphQLServer.requests[1].body.variables, {})
        assert.doesNotMatch(graphQLServer.requests[1].body.query ?? "", /usage|invoices|invoiceAfter/)
        // Step 2 selects exactly the located subscription; the invoice cursor only reaches its invoice connection.
        assert.equal(graphQLServer.requests[2].body.operationName, "LicenseDetailSubscription")
        assert.deepEqual(graphQLServer.requests[2].body.variables, { subscriptionAfter: "license-8a", invoiceAfter: "invoice-25" })
        assert.match(graphQLServer.requests[2].body.query ?? "", /subscriptions\(after: \$subscriptionAfter, first: 1\)/)
        assert.deepEqual(
            body.customers.map((customer: { id: string }) => customer.id),
            ["gid://crater/Customer/8"]
        )
        assert.deepEqual(
            body.licenses.map((license: { id: string }) => license.id),
            ["gid://crater/Subscription/9"]
        )
        assert.equal(body.licenses[0].endDate, "2026-09-01T00:00:00Z")
        assert.equal(body.licenses[0].licenseId, "gid://crater/License/9")
        assert.equal(body.licenses[0].status, "ACTIVE")
        assert.deepEqual(body.licenses[0].invoices, [
            {
                createdAt: "2026-08-01T00:00:00Z",
                currency: "eur",
                id: "gid://crater/Invoice/12",
                invoiceNumber: "INV-0012",
                status: "paid",
                stripePdfUrl: "https://pay.stripe.com/invoice/example/pdf",
                total: 13500,
            },
        ])
        assert.match(graphQLServer.requests[2].body.query ?? "", /invoices\(after: \$invoiceAfter, first: 25\)/)
        assert.match(graphQLServer.requests[2].body.query ?? "", /endDate/)
        assert.deepEqual(
            body.navigationLicenses.map((license: { id: string }) => license.id),
            ["gid://crater/Subscription/9", "gid://crater/Subscription/8"]
        )
        assert.doesNotMatch(graphQLServer.requests[0].body.query ?? "", /aiTokens/)
        // Usage reads Sagittarius live, so only the detail query asks for it and passes it through unchanged.
        assert.match(graphQLServer.requests[2].body.query ?? "", /usage \{/)
        assert.doesNotMatch(graphQLServer.requests[0].body.query ?? "", /usage/)
        assert.deepEqual(body.licenses[0].usage, {
            availability: "available",
            aiTokens: { allowance: "500000000", exceeded: false, remaining: "380000000", used: "120000000" },
            lastUpdatedAt: "2026-08-12T09:00:00Z",
            periodEnd: "2026-09-01T00:00:00Z",
            periodStart: "2026-08-01T00:00:00Z",
            resetsAt: "2026-09-01T00:00:00Z",
            workflowExecutions: { allowance: "250000", exceeded: false, remaining: "250000", used: "0" },
        })
    })
})

const detailUrl = (subscriptionNumber: number) =>
    `https://example.com/api/crater/licenses?view=license&customerId=gid%3A%2F%2Fcrater%2FCustomer%2F8&licenseId=gid%3A%2F%2Fcrater%2FSubscription%2F${subscriptionNumber}&includeNavigation=false`

function positionPage(ids: number[], pageInfo: { endCursor: string | null; hasNextPage: boolean }) {
    return {
        data: {
            currentUser: {
                customer: {
                    id: "gid://crater/Customer/8",
                    subscriptions: { edges: ids.map((id) => ({ cursor: `cursor-${id}`, node: { id: `gid://crater/Subscription/${id}` } })), pageInfo },
                },
            },
        },
    }
}

function detailPage(subscriptionNumber: number) {
    return {
        data: {
            currentUser: {
                customer: {
                    id: "gid://crater/Customer/8",
                    customerType: "business",
                    subscriptions: {
                        count: 3,
                        nodes: [
                            {
                                id: `gid://crater/Subscription/${subscriptionNumber}`,
                                plan: "PRO",
                                status: "ACTIVE",
                                updatedAt: "2026-08-12T10:00:00Z",
                                currentLicense: { id: `gid://crater/License/${subscriptionNumber}`, invoices: { count: 0, nodes: [], pageInfo: { endCursor: null, hasNextPage: false } } },
                            },
                        ],
                    },
                },
            },
        },
    }
}

test("license detail locates a subscription beyond the first id page", async () => {
    await withGraphQLServer(
        [positionPage([1, 2], { endCursor: "cursor-2", hasNextPage: true }), positionPage([3], { endCursor: "cursor-3", hasNextPage: false }), detailPage(3)],
        async (graphQLServer) => {
            const response = await getLicenseDashboard(new Request(detailUrl(3), { headers: sessionHeaders }))

            assert.equal(response.status, 200)
            assert.deepEqual(
                graphQLServer.requests.map((request) => request.body.operationName),
                ["InvoiceSubscriptionPosition", "InvoiceSubscriptionPosition", "LicenseDetailSubscription"]
            )
            assert.deepEqual(graphQLServer.requests[1].body.variables, { subscriptionAfter: "cursor-2" })
            // First entry on a later page: the end cursor of the previous page selects it.
            assert.deepEqual(graphQLServer.requests[2].body.variables, { subscriptionAfter: "cursor-2" })
            assert.equal((await response.json()).licenses[0].id, "gid://crater/Subscription/3")
        }
    )
})

test("license detail returns 404 without requesting usage or invoices when the subscription is not the user's", async () => {
    await withGraphQLServer([positionPage([1, 2], { endCursor: "cursor-2", hasNextPage: false })], async (graphQLServer) => {
        const response = await getLicenseDashboard(new Request(detailUrl(9), { headers: sessionHeaders }))

        assert.equal(response.status, 404)
        assert.equal(graphQLServer.requests.length, 1)
        assert.equal(graphQLServer.requests[0].body.operationName, "InvoiceSubscriptionPosition")
    })
})

test("license detail locates the subscription again when it moved before the detail query", async () => {
    await withGraphQLServer(
        [positionPage([1, 2], { endCursor: "cursor-2", hasNextPage: false }), detailPage(1), positionPage([2, 1], { endCursor: "cursor-1", hasNextPage: false }), detailPage(2)],
        async (graphQLServer) => {
            const response = await getLicenseDashboard(new Request(detailUrl(2), { headers: sessionHeaders }))

            assert.equal(response.status, 200)
            assert.deepEqual(graphQLServer.requests[1].body.variables, { subscriptionAfter: "cursor-1" })
            assert.deepEqual(graphQLServer.requests[3].body.variables, {})
            assert.equal((await response.json()).licenses[0].id, "gid://crater/Subscription/2")
        }
    )
})

test("license detail fails safely when Crater keeps returning a different subscription", async () => {
    await withGraphQLServer(
        [positionPage([1, 2], { endCursor: "cursor-2", hasNextPage: false }), detailPage(1), positionPage([1, 2], { endCursor: "cursor-2", hasNextPage: false }), detailPage(1)],
        async (graphQLServer) => {
            const response = await getLicenseDashboard(new Request(detailUrl(2), { headers: sessionHeaders }))

            assert.equal(response.status, 502)
            assert.equal(graphQLServer.requests.length, 4)
            assert.doesNotMatch(JSON.stringify(await response.json()), /Subscription\/1/)
        }
    )
})

test("paginates licenses on a customer detail page", async () => {
    await withGraphQLServer([
        {
            data: {
                currentUser: {
                    customer: {
                        customerType: "personal",
                        id: "gid://crater/Customer/1",
                        subscriptions: {
                            count: 51,
                            nodes: [{ id: "gid://crater/Subscription/26", plan: "PRO" }],
                            pageInfo: { endCursor: "license-50", hasNextPage: true },
                        },
                    },
                },
            },
        },
    ], async (graphQLServer) => {
        const response = await getLicenseDashboard(
            new Request("https://example.com/api/crater/licenses?view=customer&customerId=gid%3A%2F%2Fcrater%2FCustomer%2F1&licenseAfter=license-25&includeNavigation=false", {
                headers: sessionHeaders,
            })
        )

        assert.equal(response.status, 200)
        assert.equal(graphQLServer.requests.length, 1)
        assert.equal(graphQLServer.requests[0].body.operationName, "LicenseCustomerDetail")
        assert.deepEqual(graphQLServer.requests[0].body.variables, { licenseAfter: "license-25" })
        const body = await response.json()
        assert.deepEqual(body.pagination, { licenses: { endCursor: "license-50", hasNextPage: true, totalCount: 51 } })
        assert.deepEqual(
            body.licenses.map((license: { id: string }) => license.id),
            ["gid://crater/Subscription/26"]
        )
    })
})

test("license dashboard does not turn an Authorization header token into a session cookie", async () => {
    await withGraphQLServer([
        {
            data: {
                currentUser: {
                    customer: {
                        customerType: "personal",
                        id: "gid://crater/Customer/1",
                        subscriptions: { count: 0, nodes: [], pageInfo: { endCursor: null, hasNextPage: false } },
                    },
                },
            },
        },
    ], async (graphQLServer) => {
        const response = await getLicenseDashboard(
            new Request("https://example.com/api/crater/licenses?view=customer&customerId=gid%3A%2F%2Fcrater%2FCustomer%2F1&includeNavigation=false", {
                headers: sessionHeaders,
            })
        )

        assert.equal(response.status, 200)
        assert.equal(graphQLServer.requests[0].authorization, "Session c_ust_example")
        assert.deepEqual(response.headers.getSetCookie(), [])
    })
})

test("opens the customer page of the user's own customer", async () => {
    await withGraphQLServer([
        { data: { currentUser: { customer: { id: "gid://crater/Customer/26", customerType: "BUSINESS", subscriptions: { edges: [] } } } } },
        {
            data: {
                currentUser: {
                    customer: {
                        customerType: "BUSINESS",
                        id: "gid://crater/Customer/26",
                        subscriptions: { count: 0, nodes: [], pageInfo: { endCursor: null, hasNextPage: false } },
                    },
                },
            },
        },
    ], async (graphQLServer) => {
        const response = await getLicenseDashboard(new Request("https://example.com/api/crater/licenses?view=customer&customerId=gid%3A%2F%2Fcrater%2FCustomer%2F26", { headers: sessionHeaders }))

        assert.equal(response.status, 200)
        assert.equal(graphQLServer.requests[0].body.operationName, "CustomerNavigationPage")
        assert.equal(graphQLServer.requests[1].body.operationName, "LicenseCustomerDetail")
        assert.deepEqual(graphQLServer.requests[1].body.variables, {})
        assert.deepEqual(await response.json(), {
            customers: [{ customerType: "business", id: "gid://crater/Customer/26", subscriptionCount: 0 }],
            licenses: [],
            navigationLicenses: [],
            pagination: { licenses: { endCursor: null, hasNextPage: false, totalCount: 0 } },
        })
    })
})

test("refuses customer and license pages of a customer the user does not manage", async () => {
    const ownCustomer = { data: { currentUser: { customer: { id: "gid://crater/Customer/26", subscriptions: { edges: [] } } } } }
    for (const query of [
        "view=customer&customerId=gid%3A%2F%2Fcrater%2FCustomer%2F25",
        "view=license&customerId=gid%3A%2F%2Fcrater%2FCustomer%2F25&licenseId=gid%3A%2F%2Fcrater%2FSubscription%2F1",
    ]) {
        await withGraphQLServer([ownCustomer], async (graphQLServer) => {
            const response = await getLicenseDashboard(new Request(`https://example.com/api/crater/licenses?${query}`, { headers: sessionHeaders }))

            assert.equal(response.status, 404)
            assert.equal(graphQLServer.requests.length, 1)
        })
    }
})

test("a user without a customer sees an empty dashboard", async () => {
    await withGraphQLServer([{ data: { currentUser: { customer: null } } }, { data: { currentUser: { customer: null } } }], async () => {
        const response = await getLicenseDashboard(new Request("https://example.com/api/crater/licenses", { headers: sessionHeaders }))

        assert.equal(response.status, 200)
        assert.deepEqual(await response.json(), {
            customers: [],
            licenses: [],
            navigationLicenses: [],
            pagination: { customers: { endCursor: null, hasNextPage: false, totalCount: 0 } },
        })
    })
})

test("links a cloud license through the authenticated namespace selection callback", async () => {
    await withGraphQLServer([
        {
            data: {
                usersLogin: {
                    errors: [],
                    userSession: {
                        active: true,
                        createdAt: "2026-08-12T10:00:00Z",
                        id: "gid://crater/UserSession/9",
                        token: "namespace-callback-session",
                        updatedAt: "2026-08-12T10:00:00Z",
                    },
                },
            },
        },
        {
            data: {
                subscriptionsLinkNamespace: {
                    errors: [],
                    subscription: {
                        id: "gid://crater/Subscription/9",
                    },
                },
            },
        },
    ], async (graphQLServer) => {
        const returnPath = "/en/licenses/customer/3/license/9/edit"
        const response = await selectLicenseNamespace(
            startedLoginCallback(
                `https://0.0.0.0:3000/api/crater/licenses/namespace/callback?returnPath=${encodeURIComponent(returnPath)}&namespace=${encodeURIComponent("gid://sagittarius/Namespace/9")}&token=sagittarius-secret`
            )
        )

        assert.equal(response.status, 307)
        assert.equal(response.headers.get("location"), `https://code0.example${returnPath}?namespaceLinked=true`)
        assert.match(response.headers.get("set-cookie") ?? "", /crater_session=namespace-callback-session/)
        assert.deepEqual(graphQLServer.requests[0].body.variables, {
            input: { sagittariusToken: "sagittarius-secret" },
        })
        assert.equal(graphQLServer.requests[1].authorization, "Session namespace-callback-session")
        assert.equal(graphQLServer.requests[1].body.operationName, "SubscriptionsLinkNamespace")
        assert.deepEqual(graphQLServer.requests[1].body.variables, {
            input: { id: "gid://crater/Subscription/9", namespaceId: "gid://sagittarius/Namespace/9" },
        })
    })
})

test("license namespace callback requires a namespace selected by Sagittarius", async () => {
    const returnPath = "/de/licenses/customer/3/license/9/edit"
    const response = await selectLicenseNamespace(startedLoginCallback(`https://0.0.0.0:3000/api/crater/licenses/namespace/callback?returnPath=${encodeURIComponent(returnPath)}&token=sagittarius-secret`))

    assert.equal(response.status, 307)
    assert.equal(response.headers.get("location"), `https://code0.example${returnPath}?namespaceError=selection`)
})

test("license namespace callback rejects return paths that are not exact license routes", async () => {
    for (const returnPath of ["https://evil.example/collect", "//evil.example/en/licenses/customer/3/license/9", "//0.0.0.0:3000/en/licenses/customer/3/license/9", "/en/licenses"]) {
        const response = await selectLicenseNamespace(
            new Request(
                `https://0.0.0.0:3000/api/crater/licenses/namespace/callback?returnPath=${encodeURIComponent(returnPath)}&namespace=${encodeURIComponent("gid://sagittarius/Namespace/9")}&token=sagittarius-secret`
            )
        )

        assert.equal(response.status, 307)
        assert.equal(response.headers.get("location"), "https://code0.example/")
        assert.doesNotMatch(response.headers.get("location") ?? "", /token|namespace/)
    }
})
