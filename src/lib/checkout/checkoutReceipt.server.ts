import { createApolloClient } from "@/lib/apolloClient"
import type { CheckoutReceipt } from "@/lib/checkout/completionStatus"
import type { Query, QueryPaymentMethodArgs } from "@code0-tech/crater-graphql-types"
import { gql, type TypedDocumentNode } from "@apollo/client"

// `checkoutCompletionStatus` deliberately returns no invoice or payment method ids, so the receipt is read from the
// user's own customer: the subscription whose current license is the one Crater named in `READY`, its newest invoice,
// its own default payment method, and the customer's email address (the address the invoice emails go to).

type CurrentUserData = Pick<Query, "currentUser">
type SubscriptionAfterVariables = { subscriptionAfter?: string }

const CHECKOUT_RECEIPT_SUBSCRIPTION_POSITION: TypedDocumentNode<CurrentUserData, SubscriptionAfterVariables> = gql`
    query CheckoutReceiptSubscriptionPosition($subscriptionAfter: String) {
        currentUser {
            customer {
                id
                subscriptions(first: 50, after: $subscriptionAfter) {
                    edges {
                        cursor
                        node {
                            id
                            currentLicense {
                                id
                            }
                        }
                    }
                    pageInfo {
                        endCursor
                        hasNextPage
                    }
                }
            }
        }
    }
`

const CHECKOUT_RECEIPT_DETAILS: TypedDocumentNode<CurrentUserData, SubscriptionAfterVariables> = gql`
    query CheckoutReceiptDetails($subscriptionAfter: String) {
        currentUser {
            customer {
                id
                email
                subscriptions(first: 1, after: $subscriptionAfter) {
                    nodes {
                        id
                        cancelAt
                        currentPeriodEnd
                        currentLicense {
                            id
                            startDate
                            invoices(first: 1) {
                                nodes {
                                    createdAt
                                    invoiceNumber
                                }
                            }
                        }
                    }
                }
            }
        }
    }
`

// Crater reads paymentMethodId from Stripe, so it is asked for separately: a PAYMENT_METHOD_UNAVAILABLE outage then
// only drops the payment method line instead of the whole receipt.
const CHECKOUT_RECEIPT_PAYMENT_METHOD_ID: TypedDocumentNode<CurrentUserData, SubscriptionAfterVariables> = gql`
    query CheckoutReceiptPaymentMethodId($subscriptionAfter: String) {
        currentUser {
            customer {
                id
                subscriptions(first: 1, after: $subscriptionAfter) {
                    nodes {
                        id
                        paymentMethodId
                    }
                }
            }
        }
    }
`

const CHECKOUT_RECEIPT_PAYMENT_METHOD: TypedDocumentNode<Pick<Query, "paymentMethod">, QueryPaymentMethodArgs> = gql`
    query CheckoutReceiptPaymentMethod($paymentMethodId: String!) {
        paymentMethod(paymentMethodId: $paymentMethodId) {
            brand
            last4
            type
        }
    }
`

// A fresh checkout's subscription is the most recently updated one, so the first page almost always holds it.
const MAX_POSITION_PAGES = 10

type ApolloClient = ReturnType<typeof createApolloClient>

function nonEmpty(value: string | null | undefined) {
    const trimmed = value?.trim()
    return trimmed ? trimmed : null
}

function isoTime(value: unknown) {
    if (typeof value !== "string") return null
    return Number.isNaN(new Date(value).getTime()) ? null : value
}

function logReceiptError(step: string, error: unknown) {
    console.error(`Crater checkout receipt ${step} error:`, error instanceof Error ? error.name : "UnknownError")
}

/** The `after` cursor that makes `subscriptions(first: 1, after:)` select the subscription currently holding `licenseId`. */
async function locateSubscription(client: ApolloClient, customerId: string, licenseId: string) {
    const seenCursors = new Set<string>()
    let pageAfter: string | undefined
    for (let page = 0; page < MAX_POSITION_PAGES; page += 1) {
        const result = await client.query({
            query: CHECKOUT_RECEIPT_SUBSCRIPTION_POSITION,
            variables: pageAfter ? { subscriptionAfter: pageAfter } : {},
            fetchPolicy: "no-cache",
        })
        const customer = result.data?.currentUser?.customer
        if (!customer || customer.id !== customerId) return null
        const edges = customer.subscriptions?.edges ?? []
        const index = edges.findIndex((edge) => edge?.node?.currentLicense?.id === licenseId)
        if (index >= 0) {
            const subscriptionId = edges[index]?.node?.id
            if (!subscriptionId) return null
            if (index === 0) return { subscriptionId, subscriptionAfter: pageAfter }
            const previousCursor = edges[index - 1]?.cursor
            return previousCursor ? { subscriptionId, subscriptionAfter: previousCursor } : null
        }
        const pageInfo = customer.subscriptions?.pageInfo
        if (!pageInfo?.hasNextPage || !pageInfo.endCursor || seenCursors.has(pageInfo.endCursor)) return null
        seenCursors.add(pageInfo.endCursor)
        pageAfter = pageInfo.endCursor
    }
    return null
}

async function readPaymentMethod(client: ApolloClient, customerId: string, subscriptionId: string, subscriptionAfter: string | undefined) {
    try {
        const result = await client.query({
            query: CHECKOUT_RECEIPT_PAYMENT_METHOD_ID,
            variables: subscriptionAfter ? { subscriptionAfter } : {},
            fetchPolicy: "no-cache",
        })
        const customer = result.data?.currentUser?.customer
        const subscription = customer?.subscriptions?.nodes?.[0]
        if (customer?.id !== customerId || subscription?.id !== subscriptionId) return null
        const paymentMethodId = nonEmpty(subscription.paymentMethodId)
        if (!paymentMethodId) return null

        const summary = await client.query({ query: CHECKOUT_RECEIPT_PAYMENT_METHOD, variables: { paymentMethodId }, fetchPolicy: "no-cache" })
        const method = summary.data?.paymentMethod
        if (!method) return null
        const paymentMethod = { brand: nonEmpty(method.brand), last4: nonEmpty(method.last4), type: nonEmpty(method.type) }
        return paymentMethod.brand || paymentMethod.last4 || paymentMethod.type ? paymentMethod : null
    } catch (error) {
        logReceiptError("payment method", error)
        return null
    }
}

/**
 * Best effort: a receipt that cannot be read must never turn a `READY` checkout into an error, so every failure
 * resolves to `null` (or to a receipt without the affected field).
 */
export async function readCheckoutReceipt(sessionToken: string, customerId: string, licenseId: string): Promise<CheckoutReceipt | null> {
    const client = createApolloClient(sessionToken)
    try {
        const position = await locateSubscription(client, customerId, licenseId)
        if (!position) return null

        const result = await client.query({
            query: CHECKOUT_RECEIPT_DETAILS,
            variables: position.subscriptionAfter ? { subscriptionAfter: position.subscriptionAfter } : {},
            fetchPolicy: "no-cache",
        })
        const customer = result.data?.currentUser?.customer
        const subscription = customer?.subscriptions?.nodes?.[0]
        // The selection must still be the subscription that holds this license; anything else is not this checkout's receipt.
        if (!customer || customer.id !== customerId || subscription?.id !== position.subscriptionId || subscription.currentLicense?.id !== licenseId) return null

        const invoice = subscription.currentLicense.invoices?.nodes?.[0] ?? null
        const paymentMethod = await readPaymentMethod(client, customerId, position.subscriptionId, position.subscriptionAfter)

        return {
            invoiceNumber: nonEmpty(invoice?.invoiceNumber),
            purchasedAt: isoTime(invoice?.createdAt) ?? isoTime(subscription.currentLicense.startDate),
            paymentMethod,
            receiptEmail: nonEmpty(customer.email),
            nextBillingAt: subscription.cancelAt ? null : isoTime(subscription.currentPeriodEnd),
        }
    } catch (error) {
        logReceiptError("lookup", error)
        return null
    }
}
