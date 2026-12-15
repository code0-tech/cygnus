import { createApolloClient } from "@/lib/apolloClient"
import { craterExecutionErrorCode } from "@/lib/crater/api.server"
import { normalizeCraterCustomerType } from "@/lib/crater/values"
import type { Query, QueryInvoiceArgs, QueryLicenseArgs, QuerySubscriptionArgs } from "@code0-tech/crater-graphql-types"
import { gql, type TypedDocumentNode } from "@apollo/client"

const SNAPSHOT_SUBSCRIPTION: TypedDocumentNode<Pick<Query, "currentUser" | "license">, QueryLicenseArgs> = gql`
    query LicenseSnapshotSubscription($id: LicenseID!) {
        currentUser {
            customer {
                id
            }
        }
        license(id: $id) {
            subscription {
                id
            }
        }
    }
`

const SUBSCRIPTION_CUSTOMER: TypedDocumentNode<Pick<Query, "currentUser" | "subscription">, QuerySubscriptionArgs> = gql`
    query LicenseSubscriptionCustomer($id: SubscriptionID!) {
        currentUser {
            customer {
                id
                customerType
            }
        }
        subscription(id: $id) {
            id
        }
    }
`

const INVOICE_PDF_URL: TypedDocumentNode<Pick<Query, "currentUser" | "invoice">, QueryInvoiceArgs> = gql`
    query InvoicePdfUrl($id: InvoiceID!) {
        currentUser {
            customer {
                id
            }
        }
        invoice(id: $id) {
            id
            stripePdfUrl
        }
    }
`

const SUBSCRIPTION_PAYMENT_METHOD: TypedDocumentNode<Pick<Query, "subscription">, QuerySubscriptionArgs> = gql`
    query SubscriptionPaymentMethod($id: SubscriptionID!) {
        subscription(id: $id) {
            id
            paymentMethodId
        }
    }
`

export function handleLookupError(error: unknown) {
    if (craterExecutionErrorCode(error) === "UNAUTHENTICATED") return null
    throw error
}

const unauthenticated = { status: "unauthenticated" } as const
const missing = { status: "missing" } as const

export async function findSubscriptionForLicenseSnapshot(sessionToken: string, customerId: string, licenseId: QueryLicenseArgs["id"]) {
    const client = createApolloClient(sessionToken)
    const result = await client.query({ query: SNAPSHOT_SUBSCRIPTION, variables: { id: licenseId }, fetchPolicy: "no-cache" }).catch(handleLookupError)
    if (!result?.data?.currentUser) return unauthenticated
    const subscriptionId = result.data.license?.subscription?.id
    if (result.data.currentUser.customer?.id !== customerId || !subscriptionId) return missing
    return { status: "found" as const, subscriptionId }
}

export async function findCustomerForSubscription(sessionToken: string, subscriptionId: QuerySubscriptionArgs["id"]) {
    const client = createApolloClient(sessionToken)
    const result = await client.query({ query: SUBSCRIPTION_CUSTOMER, variables: { id: subscriptionId }, fetchPolicy: "no-cache" }).catch(handleLookupError)
    if (!result?.data?.currentUser) return unauthenticated
    const customer = result.data.currentUser.customer
    if (!customer?.id || !result.data.subscription) return missing
    return { status: "found" as const, customer: { id: customer.id, customerType: normalizeCraterCustomerType(customer.customerType) } }
}

export async function findSubscriptionPaymentMethodId(client: ReturnType<typeof createApolloClient>, subscriptionId: QuerySubscriptionArgs["id"]) {
    const result = await client.query({ query: SUBSCRIPTION_PAYMENT_METHOD, variables: { id: subscriptionId }, fetchPolicy: "no-cache" }).catch(handleLookupError)
    if (!result) return unauthenticated
    const subscription = result.data?.subscription
    if (!subscription) return missing
    return { status: "found" as const, paymentMethodId: subscription.paymentMethodId ?? null }
}

export async function findInvoicePdfUrl(sessionToken: string, customerId: string, invoiceId: QueryInvoiceArgs["id"]) {
    const client = createApolloClient(sessionToken)
    const result = await client.query({ query: INVOICE_PDF_URL, variables: { id: invoiceId }, fetchPolicy: "no-cache" }).catch(handleLookupError)
    if (!result?.data?.currentUser) return unauthenticated
    const invoice = result.data.invoice
    if (result.data.currentUser.customer?.id !== customerId || !invoice?.stripePdfUrl) return missing
    return { status: "found" as const, stripePdfUrl: invoice.stripePdfUrl }
}
