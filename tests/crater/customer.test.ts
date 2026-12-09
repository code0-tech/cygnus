import assert from "node:assert/strict"
import test from "node:test"
import { registerHooks } from "node:module"
import { DELETE as deleteCustomer, GET as listCustomers, PATCH as updateCustomer, POST as createOrGetCustomer } from "../../src/app/api/crater/customer/route"
import { POST as createCustomerPaymentMethodSetup } from "../../src/app/api/crater/customer/payment-method-setup/route"
import { GET as getCustomerPaymentMethods } from "../../src/app/api/crater/customer/payment-methods/route"
import { createGraphQLTestServer, withGraphQLServer } from "../helpers/graphqlTestServer"

const serverOnlyHook = registerHooks({
    resolve(specifier, context, nextResolve) {
        return nextResolve(specifier === "server-only" ? "next/dist/compiled/server-only/empty.js" : specifier, context)
    },
})
const { POST: createCheckoutSession } = await import("../../src/app/api/crater/checkout/session/route")
serverOnlyHook.deregister()

// CustomerAddressCreateInput declares all six fields non-null; the optional line2 and state are forwarded as empty strings.
const FULL_ADDRESS = { city: "Berlin", country: "DE", line1: "HauptstraÃŸe 1", postalCode: "10115" }
const FORWARDED_ADDRESS = { ...FULL_ADDRESS, line2: "", state: "" }

// Every test here reuses one session; the customer route limit itself is covered in routeRateLimits.test.ts.
const previousCustomerRateLimit = process.env.CRATER_CUSTOMER_RATE_LIMIT_MAX
test.before(() => {
    process.env.CRATER_CUSTOMER_RATE_LIMIT_MAX = "1000"
})
test.after(() => {
    if (previousCustomerRateLimit === undefined) delete process.env.CRATER_CUSTOMER_RATE_LIMIT_MAX
    else process.env.CRATER_CUSTOMER_RATE_LIMIT_MAX = previousCustomerRateLimit
})

const sessionHeaders = {
    authorization: "Session c_ust_example",
    "content-type": "application/json",
}

test("customer creation requires a Crater session", async () => {
    const response = await createOrGetCustomer(
        new Request("https://example.com/api/crater/customer", {
            method: "POST",
            headers: {
                "content-type": "application/json",
            },
            body: JSON.stringify({
                customerType: "personal",
                email: "person@example.com",
                name: "Example Person",
                address: FULL_ADDRESS,
            }),
        })
    )

    assert.equal(response.status, 403)
})


test("payment method setup requires a Crater session", async () => {
    const response = await createCustomerPaymentMethodSetup(
        new Request("https://example.com/api/crater/customer/payment-method-setup", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ customerId: "gid://crater/Customer/1" }),
        })
    )

    assert.equal(response.status, 403)
})


const VISA_SUMMARY = { brand: "visa", expiresMonth: 12, expiresYear: 2030, last4: "4242", type: "card" }

test("customer payment methods resolve every id's display details in one aliased operation", async () => {
    await withGraphQLServer([
        paymentMethodsPage(["pm_card", "pm_unavailable"]),
        { data: { paymentMethod0: VISA_SUMMARY, paymentMethod1: null } },
    ], async (graphQLServer) => {
        const response = await getCustomerPaymentMethods(
            new Request("https://example.com/api/crater/customer/payment-methods?customerId=gid%3A%2F%2Fcrater%2FCustomer%2F1", {
                headers: sessionHeaders,
            })
        )

        assert.equal(response.status, 200)
        assert.deepEqual(await response.json(), {
            paymentMethods: [
                { id: "pm_card", brand: "visa", expiresMonth: 12, expiresYear: 2030, last4: "4242", type: "card" },
                { id: "pm_unavailable", brand: null, expiresMonth: null, expiresYear: null, last4: null, type: null },
            ],
        })
        assert.equal(response.headers.get("cache-control"), "no-store")
        assert.deepEqual(
            graphQLServer.requests.map((request) => request.body.operationName),
            ["CustomerPaymentMethods", "CustomerPaymentMethodSummaries"]
        )
        assert.match(graphQLServer.requests[0].body.query ?? "", /customer \{/)
        assert.deepEqual(graphQLServer.requests[1].body.variables, { paymentMethodId0: "pm_card", paymentMethodId1: "pm_unavailable" })
        const summaryQuery = graphQLServer.requests[1].body.query ?? ""
        assert.match(summaryQuery, /paymentMethod0: paymentMethod\(paymentMethodId: \$paymentMethodId0\)/)
        assert.match(summaryQuery, /paymentMethod1: paymentMethod\(paymentMethodId: \$paymentMethodId1\)/)
        assert.doesNotMatch(summaryQuery, /customerPaymentMethod\(/)
    })
})

test("a failing alias leaves the other payment method summaries intact", async () => {
    const originalError = console.error
    const logged: string[] = []
    console.error = (...args: unknown[]) => logged.push(args.map(String).join(" "))
    try {
        await withGraphQLServer([
            paymentMethodsPage(["pm_card", "pm_stripe_down"]),
            {
                data: { paymentMethod0: VISA_SUMMARY, paymentMethod1: null },
                errors: [{ message: "Stripe unavailable", path: ["paymentMethod1"], extensions: { errorCode: "PAYMENT_METHOD_UNAVAILABLE" } }],
            },
        ], async () => {
            const response = await getCustomerPaymentMethods(
                new Request("https://example.com/api/crater/customer/payment-methods?customerId=gid%3A%2F%2Fcrater%2FCustomer%2F1", { headers: sessionHeaders })
            )
            assert.equal(response.status, 200)
            assert.deepEqual((await response.json()).paymentMethods, [
                { id: "pm_card", ...VISA_SUMMARY },
                { id: "pm_stripe_down", brand: null, expiresMonth: null, expiresYear: null, last4: null, type: null },
            ])
        })
        assert.ok(logged.some((line) => line.includes("PAYMENT_METHOD_UNAVAILABLE")))
    } finally {
        console.error = originalError
    }
})

test("customer payment methods cap the summaries Crater has to resolve", async () => {
    const ids = Array.from({ length: 30 }, (_, index) => `pm_${index}`)
    await withGraphQLServer([paymentMethodsPage(ids), { data: {} }], async (graphQLServer) => {
        const response = await getCustomerPaymentMethods(
            new Request("https://example.com/api/crater/customer/payment-methods?customerId=gid%3A%2F%2Fcrater%2FCustomer%2F1", { headers: sessionHeaders })
        )
        assert.equal(response.status, 200)
        assert.deepEqual(
            (await response.json()).paymentMethods.map((method: { id: string }) => method.id),
            ids.slice(0, 20)
        )
        assert.equal(graphQLServer.requests.length, 2)
        assert.equal(Object.keys(graphQLServer.requests[1].body.variables as object).length, 20)
    })
})

test("an empty payment method list makes no summary request", async () => {
    await withGraphQLServer([paymentMethodsPage([])], async (graphQLServer) => {
        const response = await getCustomerPaymentMethods(
            new Request("https://example.com/api/crater/customer/payment-methods?customerId=gid%3A%2F%2Fcrater%2FCustomer%2F1", { headers: sessionHeaders })
        )
        assert.deepEqual(await response.json(), { paymentMethods: [] })
        assert.equal(graphQLServer.requests.length, 1)
    })
})


test("customer payment methods include the selected subscription's default without asking Stripe for every subscription", async () => {
    const subscriptionId = "gid://crater/Subscription/9"
    await withGraphQLServer([
        paymentMethodsPage(["pm_card"]),
        {
            data: {
                currentUser: {
                    customer: {
                        id: "gid://crater/Customer/1",
                        subscriptions: {
                            edges: [
                                { cursor: "cursor-1", node: { id: "gid://crater/Subscription/1" } },
                                { cursor: "cursor-9", node: { id: subscriptionId } },
                            ],
                            pageInfo: { endCursor: "cursor-9", hasNextPage: false },
                        },
                    },
                },
            },
        },
        { data: { currentUser: { customer: { id: "gid://crater/Customer/1", subscriptions: { nodes: [{ id: subscriptionId, paymentMethodId: "pm_card" }] } } } } },
        { data: { paymentMethod0: VISA_SUMMARY } },
    ], async (graphQLServer) => {
        const response = await getCustomerPaymentMethods(
            new Request(`https://example.com/api/crater/customer/payment-methods?${new URLSearchParams({ customerId: "gid://crater/Customer/1", subscriptionId })}`, {
                headers: sessionHeaders,
            })
        )

        assert.equal(response.status, 200)
        const result = await response.json()
        assert.equal(result.subscriptionPaymentMethodId, "pm_card")
        assert.equal(result.paymentMethods.length, 1)
        assert.deepEqual(
            graphQLServer.requests.map((request) => request.body.operationName),
            ["CustomerPaymentMethods", "InvoiceSubscriptionPosition", "SubscriptionPaymentMethod", "CustomerPaymentMethodSummaries"]
        )
        assert.doesNotMatch(graphQLServer.requests[1].body.query ?? "", /paymentMethodId/)
        assert.deepEqual(graphQLServer.requests[2].body.variables, { subscriptionAfter: "cursor-1" })
    })
})

test("the cap never drops the subscription's own default payment method", async () => {
    const subscriptionId = "gid://crater/Subscription/9"
    const ids = Array.from({ length: 25 }, (_, index) => `pm_${index}`)
    await withGraphQLServer([
        paymentMethodsPage(ids),
        { data: { currentUser: { customer: { id: "gid://crater/Customer/1", subscriptions: { edges: [{ cursor: "cursor-9", node: { id: subscriptionId } }], pageInfo: { endCursor: "cursor-9", hasNextPage: false } } } } } },
        { data: { currentUser: { customer: { id: "gid://crater/Customer/1", subscriptions: { nodes: [{ id: subscriptionId, paymentMethodId: "pm_24" }] } } } } },
        { data: {} },
    ], async (graphQLServer) => {
        const response = await getCustomerPaymentMethods(
            new Request(`https://example.com/api/crater/customer/payment-methods?${new URLSearchParams({ customerId: "gid://crater/Customer/1", subscriptionId })}`, { headers: sessionHeaders })
        )
        assert.equal(response.status, 200)
        const result = await response.json()
        const returnedIds = result.paymentMethods.map((method: { id: string }) => method.id)
        assert.equal(returnedIds.length, 20)
        assert.ok(returnedIds.includes("pm_24"))
        assert.equal(result.subscriptionPaymentMethodId, "pm_24")
        assert.ok(Object.values(graphQLServer.requests[3].body.variables as object).includes("pm_24"))
    })
})

test("customer payment methods reject malformed or unknown subscriptions", async () => {
    await withGraphQLServer([], async (graphQLServer) => {
        const response = await getCustomerPaymentMethods(
            new Request("https://example.com/api/crater/customer/payment-methods?customerId=gid%3A%2F%2Fcrater%2FCustomer%2F1&subscriptionId=pm_card", { headers: sessionHeaders })
        )
        assert.equal(response.status, 400)
        assert.equal(graphQLServer.requests.length, 0)
    })

    await withGraphQLServer([
        paymentMethodsPage([]),
        { data: { currentUser: { customer: { id: "gid://crater/Customer/1", subscriptions: { edges: [], pageInfo: { endCursor: null, hasNextPage: false } } } } } },
    ], async () => {
        const response = await getCustomerPaymentMethods(
            new Request("https://example.com/api/crater/customer/payment-methods?customerId=gid%3A%2F%2Fcrater%2FCustomer%2F1&subscriptionId=gid%3A%2F%2Fcrater%2FSubscription%2F9", { headers: sessionHeaders })
        )
        assert.equal(response.status, 404)
    })
})

test("creates a Stripe payment method SetupIntent for the user's customer without naming it", async () => {
    await withGraphQLServer([
        {
            data: {
                customerPaymentMethodSetupCreate: {
                    errors: [],
                    session: { clientSecret: "seti_test_secret_test" },
                },
            },
        },
    ], async (graphQLServer) => {
        const response = await createCustomerPaymentMethodSetup(
            new Request("https://example.com/api/crater/customer/payment-method-setup", {
                method: "POST",
                headers: sessionHeaders,
                body: JSON.stringify({}),
            })
        )

        assert.equal(response.status, 201)
        assert.deepEqual(await response.json(), { clientSecret: "seti_test_secret_test" })
        assert.equal(graphQLServer.requests[0].body.operationName, "CustomerPaymentMethodSetupCreate")
        assert.deepEqual(graphQLServer.requests[0].body.variables, {
            input: {},
        })
    })
})


test("surfaces Crater payment method setup domain errors", async () => {
    await withGraphQLServer([
        {
            data: {
                customerPaymentMethodSetupCreate: {
                    errors: [{ errorCode: "INVALID_PAYMENT_METHOD_SETUP_CUSTOMER", details: [] }],
                    session: null,
                },
            },
        },
    ], async (graphQLServer) => {
        const response = await createCustomerPaymentMethodSetup(
            new Request("https://example.com/api/crater/customer/payment-method-setup", {
                method: "POST",
                headers: sessionHeaders,
                body: JSON.stringify({}),
            })
        )

        assert.equal(response.status, 422)
        assert.deepEqual(await response.json(), {
            error: "Crater could not create the payment method setup session.",
            errorCode: "INVALID_PAYMENT_METHOD_SETUP_CUSTOMER",
            details: [],
        })
    })
})


test("lists the authenticated user's checkout customers", async () => {
    await withGraphQLServer([
        {
            data: {
                currentUser: {
                    customer: {
                        address: null,
                        createdAt: "2026-08-12T12:00:00Z",
                        customerType: "PERSONAL",
                        email: "ada@example.com",
                        id: "gid://crater/Customer/1",
                        name: "Ada Lovelace",
                        phone: null,
                        updatedAt: "2026-08-12T12:00:00Z",
                    },
                },
            },
        },
    ], async (graphQLServer) => {
        const response = await listCustomers(
            new Request("https://example.com/api/crater/customer", {
                headers: { authorization: "Session customer-list-token" },
            })
        )

        assert.equal(response.status, 200)
        assert.deepEqual(await response.json(), {
            customers: [
                {
                    address: null,
                    createdAt: "2026-08-12T12:00:00Z",
                    customerType: "personal",
                    email: "ada@example.com",
                    id: "gid://crater/Customer/1",
                    name: "Ada Lovelace",
                    phone: null,
                    updatedAt: "2026-08-12T12:00:00Z",
                },
            ],
        })
        assert.equal(graphQLServer.requests[0].authorization, "Session customer-list-token")
        assert.equal(graphQLServer.requests[0].body.operationName, "CheckoutCustomer")
        assert.match(graphQLServer.requests[0].body.query ?? "", /customer \{/)
        assert.doesNotMatch(graphQLServer.requests[0].body.query ?? "", /customers/)
    })
})


test("lists no customer before customersCreate has run", async () => {
    await withGraphQLServer([{ data: { currentUser: { customer: null } } }], async () => {
        const response = await listCustomers(new Request("https://example.com/api/crater/customer", { headers: sessionHeaders }))

        assert.equal(response.status, 200)
        assert.deepEqual(await response.json(), { customers: [] })
    })
})


test("customer creation keeps Crater's CUSTOMER_ALREADY_EXISTS for a user that already manages one", async () => {
    await withGraphQLServer([{ data: { customersCreate: { customer: null, errors: [{ errorCode: "CUSTOMER_ALREADY_EXISTS", details: [] }] } } }], async () => {
        const response = await createOrGetCustomer(
            new Request("https://example.com/api/crater/customer", {
                method: "POST",
                headers: { ...sessionHeaders, "content-type": "application/json" },
                body: JSON.stringify({ customerType: "personal", name: "Ada", email: "ada@example.com", address: FULL_ADDRESS }),
            })
        )

        assert.equal(response.status, 422)
        assert.equal((await response.json()).errorCode, "CUSTOMER_ALREADY_EXISTS")
    })
})


test("customer creation sends the CustomerType enum and nothing Crater no longer accepts", async () => {
    await withGraphQLServer([
        {
            data: {
                customersCreate: {
                    errors: [],
                    customer: {
                        id: "gid://crater/Customer/1",
                        customerType: "BUSINESS",
                        email: null,
                        name: null,
                    },
                },
            },
        },
    ], async (graphQLServer) => {
        const response = await createOrGetCustomer(
            new Request("https://example.com/api/crater/customer", {
                method: "POST",
                headers: {
                    cookie: "crater_session=c_ust_example",
                    "content-type": "application/json",
                },
                body: JSON.stringify({
                    checkoutKey: "3f456ad7-c94b-4a63-aea2-17bd9dcf65be",
                    customerType: "business",
                    name: "Example",
                    email: "a@example.com",
                    address: FULL_ADDRESS,
                    draft: true,
                    reuseExisting: false,
                }),
            })
        )

        assert.equal(response.status, 201)
        assert.equal(graphQLServer.requests[0].authorization, "Session c_ust_example")
        assert.deepEqual(graphQLServer.requests[0].body.variables, { input: { customerType: "BUSINESS", name: "Example", email: "a@example.com", address: FORWARDED_ADDRESS } })
        assert.deepEqual(await response.json(), {
            id: "gid://crater/Customer/1",
            customerType: "business",
            email: null,
            name: null,
        })
        assert.doesNotMatch(graphQLServer.requests[0].body.query ?? "", /status/)
    })
})


test("customer creation forwards the required address and optional phone and tax ID", async () => {
    await withGraphQLServer([
        {
            data: {
                customersCreate: {
                    errors: [],
                    customer: {
                        id: "gid://crater/Customer/2",
                        customerType: "PERSONAL",
                        email: "ada@example.com",
                        name: "Ada Lovelace",
                    },
                },
            },
        },
    ], async (graphQLServer) => {
        const response = await createOrGetCustomer(
            new Request("https://example.com/api/crater/customer", {
                method: "POST",
                headers: sessionHeaders,
                body: JSON.stringify({
                    address: { city: "London", country: "GB", line1: "1 Main Street", postalCode: "E1 6AN" },
                    customerType: "personal",
                    email: "ada@example.com",
                    name: "Ada Lovelace",
                    phone: "+44 20 7946 0958",
                    taxIdType: "eu_vat",
                    taxIdValue: "DE123456789",
                }),
            })
        )

        assert.equal(response.status, 201)
        assert.deepEqual(graphQLServer.requests[0].body.variables, {
            input: {
                address: { city: "London", country: "GB", line1: "1 Main Street", line2: "", postalCode: "E1 6AN", state: "" },
                customerType: "PERSONAL",
                email: "ada@example.com",
                name: "Ada Lovelace",
                phone: "+44 20 7946 0958",
                taxIdType: "eu_vat",
                taxIdValue: "DE123456789",
            },
        })
        assert.equal(((await response.json()) as { customerType: string }).customerType, "personal")
    })
})


test("customer creation requires the customer type Crater cannot infer", async () => {
    const invalidBodies = [
        { email: "billing@example.com", name: "Example GmbH" },
        { customerType: "unknown" },
        { customerType: "personal" },
        { customerType: "personal", name: "Ada", email: "ada@example.com" },
        { customerType: "personal", name: "Ada", email: "ada@example.com", address: {} },
        { customerType: "personal", name: " ", email: "ada@example.com", address: FULL_ADDRESS },
        { customerType: "personal", name: "Ada", email: "invalid", address: FULL_ADDRESS },
        { customerType: "personal", name: "Ada", email: `${"a".repeat(65)}@example.com`, address: FULL_ADDRESS },
        { customerType: "personal", name: "Ada", email: `a@${"b".repeat(249)}.com`, address: FULL_ADDRESS },
        { customerType: "personal", name: "Ada", email: "ada\u0000@example.com", address: FULL_ADDRESS },
        { customerType: "personal", name: "Ada", email: "ada@example.com", address: { country: "DE" } },
        { address: "1 Main Street", customerType: "business" },
    ]

    for (const body of invalidBodies) {
        const response = await createOrGetCustomer(
            new Request("https://example.com/api/crater/customer", {
                method: "POST",
                headers: sessionHeaders,
                body: JSON.stringify(body),
            })
        )

        assert.equal(response.status, 400)
        assert.deepEqual(await response.json(), {
            error: "customerType, name, a valid email, and an address with line1, city, postalCode, and country are required.",
        })
    }
})


test("customer creation rejects incomplete tax ID fields", async () => {
    const response = await createOrGetCustomer(
        new Request("https://example.com/api/crater/customer", {
            method: "POST",
            headers: sessionHeaders,
            body: JSON.stringify({ customerType: "business", name: "Example", email: "a@example.com", address: FULL_ADDRESS, taxIdType: "eu_vat" }),
        })
    )

    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), { error: "taxIdType and taxIdValue must be provided together." })
})


test("customer creation surfaces Crater validation details", async () => {
    await withGraphQLServer([
        {
            data: {
                customersCreate: {
                    customer: null,
                    errors: [
                        {
                            errorCode: "INVALID_CUSTOMER",
                            details: [
                                { __typename: "ActiveModelError", attribute: "email", type: "invalid" },
                                { __typename: "MessageError", message: "Stripe rejected the customer." },
                            ],
                        },
                    ],
                },
            },
        },
    ], async (graphQLServer) => {
        const response = await createOrGetCustomer(
            new Request("https://example.com/api/crater/customer", {
                method: "POST",
                headers: sessionHeaders,
                body: JSON.stringify({
                    customerType: "personal",
                    email: "person@example.com",
                    name: "Example Person",
                    address: FULL_ADDRESS,
                }),
            })
        )

        assert.equal(response.status, 422)
        assert.deepEqual(await response.json(), {
            error: "Crater could not create the customer.",
            errorCode: "INVALID_CUSTOMER",
            details: ["email: invalid", "Stripe rejected the customer."],
        })
        assert.match(graphQLServer.requests[0].body.query ?? "", /\.\.\. on ActiveModelError/)
        assert.match(graphQLServer.requests[0].body.query ?? "", /\.\.\. on MessageError/)
    })
})


test("customer updates require a valid Crater customer id", async () => {
    const response = await updateCustomer(
        new Request("https://example.com/api/crater/customer", {
            method: "PATCH",
            headers: sessionHeaders,
            body: JSON.stringify({
                id: "123",
                name: "Updated name",
            }),
        })
    )

    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), {
        error: "A valid Crater customer id is required and address must be valid when provided.",
    })
})


test("checkout enforces its route limit", async () => {
    const environmentKeys = [
        "CRATER_CHECKOUT_RATE_LIMIT_MAX",
        "CRATER_CHECKOUT_RATE_LIMIT_WINDOW_SECONDS",
        "CRATER_RATE_LIMIT_TRUSTED_PROXY_HOPS",
    ] as const
    const previousEnvironment = Object.fromEntries(environmentKeys.map((key) => [key, process.env[key]]))

    process.env.CRATER_CHECKOUT_RATE_LIMIT_MAX = "1"
    process.env.CRATER_CHECKOUT_RATE_LIMIT_WINDOW_SECONDS = "90"
    process.env.CRATER_RATE_LIMIT_TRUSTED_PROXY_HOPS = "1"

    const request = (path: string) =>
        new Request(`https://example.com${path}`, {
            method: "POST",
            headers: {
                authorization: "Session c_ust_route_limit_test",
                "content-type": "application/json",
                "x-forwarded-for": "192.0.2.241",
            },
            body: JSON.stringify({}),
        })

    const originalWarn = console.warn
    const warnings: string[] = []
    console.warn = (message) => warnings.push(String(message))

    try {
        assert.equal((await createCheckoutSession(request("/api/crater/checkout/session"))).status, 400)

        const limitedResponses = [await createCheckoutSession(request("/api/crater/checkout/session"))]

        for (const response of limitedResponses) {
            assert.equal(response.status, 429)
            assert.equal(response.headers.get("retry-after"), "90")
            assert.equal(response.headers.get("ratelimit-limit"), "1")
            assert.equal(response.headers.get("ratelimit-remaining"), "0")
        }

        assert.deepEqual(warnings.map((message) => (JSON.parse(message) as { policy: string }).policy).sort(), ["checkout"])
    } finally {
        console.warn = originalWarn
        for (const key of environmentKeys) {
            const previousValue = previousEnvironment[key]
            if (previousValue === undefined) delete process.env[key]
            else process.env[key] = previousValue
        }
    }
})


function removalRequest(body: Record<string, unknown> = {}) {
    return new Request("https://example.com/api/crater/customer", {
        method: "PATCH",
        headers: sessionHeaders,
        body: JSON.stringify({ id: "gid://crater/Customer/1", removePaymentMethodId: "pm_remove", ...body }),
    })
}

function paymentMethodsPage(paymentMethods: unknown, id = "gid://crater/Customer/1") {
    return { data: { currentUser: { customer: { id, paymentMethods } } } }
}

const updatedCustomerResponse = { data: { customersUpdate: { errors: [], customer: { id: "gid://crater/Customer/1", customerType: "PERSONAL" } } } }

test("removal preserves cards added since the browser loaded its payment methods", async () => {
    await withGraphQLServer([
        paymentMethodsPage(["pm_remove", "pm_keep", "pm_added_in_other_tab"]),
        updatedCustomerResponse,
    ], async (server) => {
        const response = await updateCustomer(removalRequest())
        assert.equal(response.status, 200)
        assert.deepEqual(server.requests.map(({ body }) => body.operationName), ["CustomerPaymentMethods", "CustomersUpdate"])
        assert.deepEqual(server.requests[1].body.variables, {
            input: { id: "gid://crater/Customer/1", paymentMethods: ["pm_keep", "pm_added_in_other_tab"] },
        })
        for (const request of server.requests) assert.equal(request.authorization, sessionHeaders.authorization)
    })
})

test("rejects stale keep lists even when combined with other customer changes", async () => {
    await withGraphQLServer([], async (server) => {
        for (const paymentMethods of [[], ["pm_keep"], null, "invalid"]) {
            const response = await updateCustomer(removalRequest({ paymentMethods, name: "Changed" }))
            assert.equal(response.status, 400)
        }
        for (const removePaymentMethodId of [null, "", "  ", [], 12]) {
            assert.equal((await updateCustomer(removalRequest({ removePaymentMethodId }))).status, 400)
        }
        assert.equal(server.requests.length, 0)
    })
})

test("removal only touches the user's own customer", async () => {
    await withGraphQLServer([paymentMethodsPage(["pm_remove", "pm_added"], "gid://crater/Customer/9")], async (server) => {
        assert.equal((await updateCustomer(removalRequest())).status, 404)
        assert.equal(server.requests.length, 1)
    })
})

test("an already removed method omits reconciliation and preserves other customer changes", async () => {
    await withGraphQLServer([paymentMethodsPage(["pm_added"]), updatedCustomerResponse], async (server) => {
        assert.equal((await updateCustomer(removalRequest({ name: "Changed" }))).status, 200)
        assert.deepEqual(server.requests[1].body.variables, { input: { id: "gid://crater/Customer/1", name: "Changed" } })
    })
})

test("removing the last attached method sends an intentional empty keep list", async () => {
    await withGraphQLServer([paymentMethodsPage(["pm_remove"]), updatedCustomerResponse], async (server) => {
        assert.equal((await updateCustomer(removalRequest())).status, 200)
        assert.deepEqual(server.requests[1].body.variables, { input: { id: "gid://crater/Customer/1", paymentMethods: [] } })
    })
})

test("failed or incomplete fresh reads never reach the destructive mutation", async () => {
    const scenarios: Array<{ responses: unknown[]; status: number }> = [
        { responses: [{ errors: [{ message: "Payment methods unavailable", extensions: { errorCode: "PAYMENT_METHOD_UNAVAILABLE" } }] }], status: 503 },
        { responses: [paymentMethodsPage(null)], status: 502 },
        { responses: [paymentMethodsPage(["pm_remove", null])], status: 502 },
        { responses: [paymentMethodsPage(["pm_remove"], "gid://crater/Customer/2")], status: 404 },
        { responses: [{ data: { currentUser: null } }], status: 401 },
        { responses: [{ data: { currentUser: { customer: null } } }], status: 404 },
    ]
    for (const { responses, status } of scenarios) {
        const expectedRequests = responses.length
        await withGraphQLServer(responses, async (server) => {
            assert.equal((await updateCustomer(removalRequest())).status, status)
            assert.equal(server.requests.length, expectedRequests)
            assert.ok(server.requests.every(({ body }) => body.operationName !== "CustomersUpdate"))
        })
    }
})

test("removal retains Crater's payment-method-in-use error", async () => {
    await withGraphQLServer([
        paymentMethodsPage(["pm_remove", "pm_keep"]),
        { data: { customersUpdate: { customer: null, errors: [{ errorCode: "PAYMENT_METHOD_IN_USE" }] } } },
    ], async () => {
        const response = await updateCustomer(removalRequest())
        assert.equal(response.status, 422)
        assert.equal((await response.json()).errorCode, "PAYMENT_METHOD_IN_USE")
    })
})

test("ordinary contact updates do not read or reconcile payment methods", async () => {
    await withGraphQLServer([updatedCustomerResponse], async (server) => {
        assert.equal((await updateCustomer(removalRequest({ removePaymentMethodId: undefined, name: "Changed" }))).status, 200)
        assert.equal(server.requests.length, 1)
        assert.deepEqual(server.requests[0].body.variables, { input: { id: "gid://crater/Customer/1", name: "Changed" } })
    })
})

test("keeps Crater's execution error code and marks unavailable upstreams as retryable", async () => {
    const executionError = (errorCode: string) => ({ errors: [{ message: "Crater execution error", extensions: { errorCode } }] })
    for (const { errorCode, status } of [
        { errorCode: "PAYMENT_METHOD_UNAVAILABLE", status: 503 },
        { errorCode: "INVALID_CUSTOMER", status: 502 },
    ]) {
        await withGraphQLServer([executionError(errorCode)], async () => {
            const response = await getCustomerPaymentMethods(
                new Request("https://example.com/api/crater/customer/payment-methods?customerId=gid%3A%2F%2Fcrater%2FCustomer%2F1", { headers: sessionHeaders })
            )
            assert.equal(response.status, status)
            assert.deepEqual(await response.json(), { error: "Could not load the customer's payment methods.", errorCode })
        })
    }
})

test("tax ID updates forward a complete pair, an explicit removal, or nothing", async () => {
    const scenarios: Array<{ body: Record<string, unknown>; input: Record<string, unknown> }> = [
        { body: { taxId: { taxIdType: " eu_vat ", taxIdValue: " DE123456789 " } }, input: { taxIdType: "eu_vat", taxIdValue: "DE123456789" } },
        { body: { taxId: null }, input: { taxIdType: null, taxIdValue: null } },
        { body: { name: "Changed" }, input: { name: "Changed" } },
    ]
    for (const { body, input } of scenarios) {
        await withGraphQLServer([updatedCustomerResponse], async (server) => {
            assert.equal((await updateCustomer(removalRequest({ removePaymentMethodId: undefined, ...body }))).status, 200)
            assert.deepEqual(server.requests[0].body.variables, { input: { id: "gid://crater/Customer/1", ...input } })
            assert.match(server.requests[0].body.query ?? "", /taxId\s*{\s*taxIdType\s+taxIdValue\b/)
        })
    }
})

test("half-filled or malformed tax IDs are rejected before reaching Crater", async () => {
    await withGraphQLServer([], async (server) => {
        for (const taxId of [{ taxIdType: "eu_vat" }, { taxIdValue: "DE123456789" }, { taxIdType: " ", taxIdValue: "DE123456789" }, "DE123456789", [], 12]) {
            const response = await updateCustomer(removalRequest({ removePaymentMethodId: undefined, taxId }))
            assert.equal(response.status, 400)
            assert.deepEqual(await response.json(), { error: "taxId must be null or an object with taxIdType and taxIdValue." })
        }
        assert.equal(server.requests.length, 0)
    })
})

test("tax ID reconciliation failures keep Crater's error code", async () => {
    for (const errorCode of ["TAX_ID_UNAVAILABLE", "INVALID_CUSTOMER"]) {
        await withGraphQLServer([{ data: { customersUpdate: { customer: null, errors: [{ errorCode }] } } }], async () => {
            const response = await updateCustomer(removalRequest({ removePaymentMethodId: undefined, taxId: { taxIdType: "eu_vat", taxIdValue: "DE123456789" } }))
            assert.equal(response.status, 422)
            assert.equal((await response.json()).errorCode, errorCode)
        })
    }
})

const deletionRequest = (body: unknown, headers: Record<string, string> = sessionHeaders) =>
    new Request("https://example.com/api/crater/customer", { method: "DELETE", headers, body: JSON.stringify(body) })

test("customer deletion requires a Crater session", async () => {
    await withGraphQLServer([], async (server) => {
        const response = await deleteCustomer(deletionRequest({ id: "gid://crater/Customer/1" }, { "content-type": "application/json" }))
        assert.equal(response.status, 403)
        assert.equal(server.requests.length, 0)
    })
})

test("customer deletion rejects a missing or malformed id before reaching Crater", async () => {
    await withGraphQLServer([], async (server) => {
        for (const body of [{}, { id: "123" }, { id: 1 }, null]) {
            const response = await deleteCustomer(deletionRequest(body))
            assert.equal(response.status, 400)
            assert.deepEqual(await response.json(), { error: "A valid Crater customer id is required." })
        }
        assert.equal(server.requests.length, 0)
    })
})

test("customer deletion sends customersDelete with the customer id and returns the deleted id", async () => {
    await withGraphQLServer([{ data: { customersDelete: { customer: { id: "gid://crater/Customer/1" }, errors: [] } } }], async (server) => {
        const response = await deleteCustomer(deletionRequest({ id: " gid://crater/Customer/1 " }))
        assert.equal(response.status, 200)
        assert.deepEqual(await response.json(), { id: "gid://crater/Customer/1" })
        assert.equal(response.headers.get("cache-control"), "no-store")
        assert.equal(server.requests.length, 1)
        assert.equal(server.requests[0].body.operationName, "CustomersDelete")
        assert.deepEqual(server.requests[0].body.variables, { input: { id: "gid://crater/Customer/1" } })
    })
})

test("customer deletion keeps Crater's payload error codes", async () => {
    for (const errorCode of ["INVALID_CUSTOMER", "MISSING_PERMISSION"]) {
        await withGraphQLServer([{ data: { customersDelete: { customer: null, errors: [{ errorCode }] } } }], async () => {
            const response = await deleteCustomer(deletionRequest({ id: "gid://crater/Customer/1" }))
            assert.equal(response.status, 422)
            const body = await response.json()
            assert.equal(body.error, "Crater could not delete the customer.")
            assert.equal(body.errorCode, errorCode)
        })
    }
})

test("customer deletion keeps Crater's execution error code", async () => {
    await withGraphQLServer([{ errors: [{ message: "Crater execution error", extensions: { errorCode: "INVALID_CUSTOMER" } }] }], async () => {
        const response = await deleteCustomer(deletionRequest({ id: "gid://crater/Customer/1" }))
        assert.equal(response.status, 502)
        assert.deepEqual(await response.json(), { error: "Could not delete Crater customer.", errorCode: "INVALID_CUSTOMER" })
    })
})
