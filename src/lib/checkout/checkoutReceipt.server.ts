import { createApolloClient } from "@/lib/apolloClient"
import type { CheckoutReceipt } from "@/lib/checkout/completionStatus"
import { isLicenseId } from "@/lib/crater/request"
import { findSubscriptionPaymentMethodId } from "@/lib/licenses/snapshotLookup.server"
import type { Query, QueryLicenseArgs, QueryPaymentMethodArgs, QuerySubscriptionArgs } from "@code0-tech/crater-graphql-types"
import { gql, type TypedDocumentNode } from "@apollo/client"

const CHECKOUT_RECEIPT: TypedDocumentNode<Pick<Query, "currentUser" | "license">, { licenseId: QueryLicenseArgs["id"] }> = gql`
    query CheckoutReceipt($licenseId: LicenseID!) {
        currentUser {
            customer {
                id
                email
            }
        }
        license(id: $licenseId) {
            id
            startDate
            invoices(first: 1) {
                nodes {
                    createdAt
                    invoiceNumber
                }
            }
            subscription {
                id
                cancelAt
                currentPeriodEnd
                currentLicense {
                    id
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

// A live Stripe failure must only drop the payment method from the receipt.
async function readPaymentMethod(client: ApolloClient, subscriptionId: QuerySubscriptionArgs["id"]) {
    try {
        const subscription = await findSubscriptionPaymentMethodId(client, subscriptionId)
        if (subscription.status !== "found") return null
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
    try {
        if (!isLicenseId(licenseId)) return null
        const client = createApolloClient(sessionToken)
        const result = await client.query({ query: CHECKOUT_RECEIPT, variables: { licenseId }, fetchPolicy: "no-cache" })
        const customer = result.data?.currentUser?.customer
        const license = result.data?.license
        const subscription = license?.subscription
        // Historical snapshots also resolve, but their invoices belong to the entire subscription.
        if (customer?.id !== customerId || license?.id !== licenseId || !subscription?.id || subscription.currentLicense?.id !== licenseId) return null

        const invoice = license.invoices?.nodes?.[0]
        const paymentMethod = await readPaymentMethod(client, subscription.id)

        return {
            invoiceNumber: nonEmpty(invoice?.invoiceNumber),
            purchasedAt: isoTime(invoice?.createdAt) ?? isoTime(license.startDate),
            paymentMethod,
            receiptEmail: nonEmpty(customer.email),
            nextBillingAt: subscription.cancelAt ? null : isoTime(subscription.currentPeriodEnd),
        }
    } catch (error) {
        logReceiptError("lookup", error)
        return null
    }
}
