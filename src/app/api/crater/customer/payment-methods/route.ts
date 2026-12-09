import { createApolloClient } from "@/lib/apolloClient"
import { craterJson, withCraterSession } from "@/lib/crater/api.server"
import { readCustomerPaymentMethodIds } from "@/lib/crater/customerPaymentMethods.server"
import { isCustomerId, isSubscriptionId } from "@/lib/crater/request"
import { findSubscriptionPaymentMethodId } from "@/lib/licenses/snapshotLookup.server"
import type { CustomerPaymentMethodSummary } from "@/lib/licenses/types"
import type { PaymentMethodSummary } from "@code0-tech/crater-graphql-types"
import { CombinedGraphQLErrors } from "@apollo/client/errors"
import { gql, type TypedDocumentNode } from "@apollo/client"

export const runtime = "nodejs"

/**
 * Upper bound on the summaries resolved per request. Each `paymentMethod` field can make Crater call Stripe on a cache
 * miss, and `Customer.paymentMethods` auto-paginates without a limit, so the display list is capped. Removal is not
 * affected: it diffs against a fresh, complete read of the attached ids on the server.
 */
const MAX_RESOLVED_PAYMENT_METHODS = 20

type CustomerPaymentMethodsData = Record<string, PaymentMethodSummary | null>
type CustomerPaymentMethodsVariables = Record<string, string>

const alias = (index: number) => `paymentMethod${index}`
const variable = (index: number) => `paymentMethodId${index}`

// One operation for all ids: aliases keep the fields apart, and a failing alias leaves the others intact.
function customerPaymentMethodSummariesQuery(count: number): TypedDocumentNode<CustomerPaymentMethodsData, CustomerPaymentMethodsVariables> {
    const indexes = Array.from({ length: count }, (_, index) => index)
    const variableDefinitions = indexes.map((index) => `$${variable(index)}: String!`).join(", ")
    const fields = indexes.map((index) => `${alias(index)}: paymentMethod(paymentMethodId: $${variable(index)}) { ...CustomerPaymentMethodSummary }`).join("\n")
    return gql(`
        query CustomerPaymentMethodSummaries(${variableDefinitions}) {
            ${fields}
        }

        fragment CustomerPaymentMethodSummary on PaymentMethodSummary {
            brand
            expiresMonth
            expiresYear
            last4
            type
        }
    `)
}

function paymentMethodSummary(id: string, method: PaymentMethodSummary | null | undefined): CustomerPaymentMethodSummary {
    return {
        id,
        brand: method?.brand ?? null,
        expiresMonth: typeof method?.expiresMonth === "number" ? method.expiresMonth : null,
        expiresYear: typeof method?.expiresYear === "number" ? method.expiresYear : null,
        last4: method?.last4 ?? null,
        type: method?.type ?? null,
    }
}

/** The ids to resolve, capped, keeping the subscription's default so the edit dialog can always show it. */
function selectPaymentMethodIds(paymentMethodIds: string[], requiredId?: string | null) {
    const unique = [...new Set(paymentMethodIds)]
    const selected = unique.slice(0, MAX_RESOLVED_PAYMENT_METHODS)
    if (requiredId && unique.includes(requiredId) && !selected.includes(requiredId)) {
        selected[selected.length - 1] = requiredId
    }
    return selected
}

function logSummaryErrors(error: unknown) {
    const codes = CombinedGraphQLErrors.is(error)
        ? [...new Set(error.errors.map((graphQLError) => (typeof graphQLError.extensions?.errorCode === "string" ? graphQLError.extensions.errorCode : "UNKNOWN")))]
        : [error instanceof Error ? error.name : "UnknownError"]
    console.error("Crater customer payment method summary error:", codes.join(","))
}

async function resolvePaymentMethods(client: ReturnType<typeof createApolloClient>, paymentMethodIds: string[]) {
    if (!paymentMethodIds.length) return []

    const variables = Object.fromEntries(paymentMethodIds.map((paymentMethodId, index) => [variable(index), paymentMethodId]))
    try {
        const result = await client.query({
            query: customerPaymentMethodSummariesQuery(paymentMethodIds.length),
            variables,
            fetchPolicy: "no-cache",
            errorPolicy: "all",
        })
        if (result.error) logSummaryErrors(result.error)
        return paymentMethodIds.map((paymentMethodId, index) => paymentMethodSummary(paymentMethodId, result.data?.[alias(index)]))
    } catch (error) {
        // The display details are optional: a transport failure leaves the ids without summaries.
        logSummaryErrors(error)
        return paymentMethodIds.map((paymentMethodId) => paymentMethodSummary(paymentMethodId, null))
    }
}

export const GET = withCraterSession({ log: "Crater customer payment methods error", error: "Could not load the customer's payment methods.", rateLimit: "dashboard" }, async (request, token) => {
    const searchParams = new URL(request.url).searchParams
    const customerId = searchParams.get("customerId")?.trim() ?? ""
    const subscriptionId = searchParams.get("subscriptionId")?.trim()
    if (!isCustomerId(customerId)) return craterJson({ error: "A valid Crater customer id is required." }, 400)
    if (subscriptionId !== undefined && !isSubscriptionId(subscriptionId)) return craterJson({ error: "A valid Crater subscription id is required." }, 400)

    const client = createApolloClient(token)
    const current = await readCustomerPaymentMethodIds(client, customerId)
    if (current.response) return current.response
    if (!subscriptionId) return craterJson({ paymentMethods: await resolvePaymentMethods(client, selectPaymentMethodIds(current.paymentMethodIds)) })

    // The license dashboard leaves Subscription.paymentMethodId out because Crater reads it from Stripe, so the edit
    // dialog asks for it here, where a Stripe outage only affects the payment method section. It is read before the
    // summaries so the cap never drops the subscription's own default.
    const subscription = await findSubscriptionPaymentMethodId(token, customerId, subscriptionId)
    if (subscription.status === "unauthenticated") return craterJson({ error: "The Crater session has no authenticated user." }, 401)
    if (subscription.status === "missing") return craterJson({ error: "The subscription was not found." }, 404)
    const paymentMethods = await resolvePaymentMethods(client, selectPaymentMethodIds(current.paymentMethodIds, subscription.paymentMethodId))
    return craterJson({ paymentMethods, subscriptionPaymentMethodId: subscription.paymentMethodId })
})
