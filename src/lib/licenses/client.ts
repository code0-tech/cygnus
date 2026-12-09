import type { SubscriptionUpdateResult } from "@/lib/subscription/types"
import type { ExtraordinaryTerminationReason } from "@/lib/subscription/terminationReasons"
import { resolveCustomerRouteId, resolveSubscriptionRouteId } from "@/lib/licenses/routes"
import type { CustomerPaymentMethodSummary, LicenseDashboardData } from "@/lib/licenses/types"
import { clearCheckoutContactDraft } from "@/lib/checkout/checkoutDraft"

type PaginatedLicenseResource = "customers" | "invoices" | "licenses"

interface LicenseDashboardRequest {
    cursor: string
    resource: PaginatedLicenseResource
}

export interface LicenseCustomerUpdate {
    id: string
    name?: string | null
    email?: string | null
    phone?: string | null
    address?: {
        line1?: string | null
        line2?: string | null
        city?: string | null
        state?: string | null
        postalCode?: string | null
        country?: string | null
    }
    removePaymentMethodId?: string
}

export function createLicenseDashboardDataKey(pathname: string) {
    const params = new URLSearchParams()
    const pathSegments = pathname.split("/").filter(Boolean)
    const customerSegmentIndex = pathSegments.indexOf("customer")
    const licenseSegmentIndex = pathSegments.indexOf("license")

    if (customerSegmentIndex >= 0 && pathSegments[customerSegmentIndex + 1]) {
        params.set("view", licenseSegmentIndex >= 0 ? "license" : "customer")
        params.set("customerId", resolveCustomerRouteId(pathSegments[customerSegmentIndex + 1]))
        if (licenseSegmentIndex >= 0 && pathSegments[licenseSegmentIndex + 1]) {
            params.set("licenseId", resolveSubscriptionRouteId(pathSegments[licenseSegmentIndex + 1]))
        }
    }

    return params.toString()
}

interface LicenseDashboardFetchOptions {
    /** Whether the sidebar navigation (every license of the customer) is requested. Never sent with a pagination request. */
    includeNavigation?: boolean
    origin: string
    pagination?: LicenseDashboardRequest
    signal?: AbortSignal
}

function createLicenseDashboardUrl(dataKey: string, { includeNavigation = true, origin, pagination }: LicenseDashboardFetchOptions) {
    const dataUrl = new URL("/api/crater/licenses", origin)
    dataUrl.search = dataKey

    if (pagination) {
        const cursorName = pagination.resource === "customers" ? "customerAfter" : pagination.resource === "licenses" ? "licenseAfter" : "invoiceAfter"
        dataUrl.searchParams.set(cursorName, pagination.cursor)
    }
    if (pagination || !includeNavigation) dataUrl.searchParams.set("includeNavigation", "false")

    return dataUrl
}

export async function fetchLicenseDashboard(dataKey: string, options: LicenseDashboardFetchOptions) {
    const response = await fetch(createLicenseDashboardUrl(dataKey, options), {
        cache: "no-store",
        credentials: "same-origin",
        signal: options.signal,
    })

    return {
        status: response.status,
        data: response.ok ? ((await response.json()) as LicenseDashboardData) : null,
    }
}

export async function logoutLicenseSession() {
    clearCheckoutContactDraft()
    const response = await fetch("/api/crater/auth/session", { method: "DELETE", credentials: "same-origin" })
    if (!response.ok) {
        const result: unknown = await response.json().catch(() => null)
        if (!result || typeof result !== "object" || !("authenticated" in result) || result.authenticated !== false) {
            throw new Error("Could not log out.")
        }
    }
}

async function updateLicenseCustomerRequest(request: LicenseCustomerUpdate) {
    return fetch("/api/crater/customer", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(request),
    })
}

export async function updateLicenseCustomer(request: LicenseCustomerUpdate, errorMessage: string) {
    const response = await updateLicenseCustomerRequest(request)
    if (!response.ok) throw new Error(errorMessage)
}

export async function removeLicenseCustomerPaymentMethod(customerId: string, paymentMethodId: string) {
    const response = await updateLicenseCustomerRequest({ id: customerId, removePaymentMethodId: paymentMethodId })
    if (response.ok) return

    const result: unknown = await response.json().catch(() => null)
    const errorCode = result && typeof result === "object" && "errorCode" in result ? result.errorCode : null
    return typeof errorCode === "string" ? errorCode : "UNKNOWN"
}

/** Deletes the customer; resolves to Crater's error code when it refuses, or nothing on success. */
export async function deleteLicenseCustomer(customerId: string) {
    const response = await fetch("/api/crater/customer", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: customerId }),
    })
    if (response.ok) return

    const result: unknown = await response.json().catch(() => null)
    const errorCode = result && typeof result === "object" && "errorCode" in result ? result.errorCode : null
    return typeof errorCode === "string" ? errorCode : "UNKNOWN"
}

async function updateLicenseSubscription(path: "/api/crater/subscriptions/cancel" | "/api/crater/subscriptions/resume", id: string, errorMessage: string, immediately = false) {
    const response = await fetch(path, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, ...(immediately ? { immediately: true } : {}) }),
    })
    if (!response.ok) throw new Error(errorMessage)

    const result: unknown = await response.json()
    return result && typeof result === "object" ? (result as SubscriptionUpdateResult) : {}
}

export function cancelLicenseSubscription(id: string, errorMessage: string, immediately = false) {
    return updateLicenseSubscription("/api/crater/subscriptions/cancel", id, errorMessage, immediately)
}

export function resumeLicenseSubscription(id: string, errorMessage: string) {
    return updateLicenseSubscription("/api/crater/subscriptions/resume", id, errorMessage)
}

export async function requestExtraordinaryTermination(id: string, reason: ExtraordinaryTerminationReason, errorMessage: string) {
    const response = await fetch("/api/crater/subscriptions/extraordinary-termination", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, reason }),
    })
    if (!response.ok) throw new Error(errorMessage)
}

export async function createPaymentMethodSetup(errorMessage: string) {
    const response = await fetch("/api/crater/customer/payment-method-setup", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
    })
    const result: unknown = await response.json()
    if (!response.ok || !result || typeof result !== "object" || !("clientSecret" in result) || typeof result.clientSecret !== "string") throw new Error(errorMessage)
    return result.clientSecret
}

export async function createInvoicePaymentSession(invoiceId: string, errorMessage: string) {
    const response = await fetch("/api/crater/invoices/payment-session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ invoiceId }),
    })
    const result: unknown = await response.json().catch(() => null)
    if (!response.ok || !result || typeof result !== "object" || !("clientSecret" in result) || typeof result.clientSecret !== "string") throw new Error(errorMessage)
    return result.clientSecret
}

export interface CustomerPaymentMethodsResult {
    paymentMethods: CustomerPaymentMethodSummary[]
    subscriptionPaymentMethodId?: string | null
}

export async function fetchCustomerPaymentMethods(customerId: string, signal: AbortSignal, subscriptionId?: string): Promise<CustomerPaymentMethodsResult> {
    const url = new URL("/api/crater/customer/payment-methods", window.location.origin)
    url.searchParams.set("customerId", customerId)
    if (subscriptionId) url.searchParams.set("subscriptionId", subscriptionId)

    const response = await fetch(url, { cache: "no-store", credentials: "same-origin", signal })
    const result: unknown = await response.json()
    if (!response.ok || !result || typeof result !== "object" || !("paymentMethods" in result) || !Array.isArray(result.paymentMethods)) {
        throw new Error("Invalid payment methods response.")
    }

    const subscriptionPaymentMethodId = "subscriptionPaymentMethodId" in result ? result.subscriptionPaymentMethodId : undefined
    if (subscriptionId && subscriptionPaymentMethodId !== null && typeof subscriptionPaymentMethodId !== "string") {
        throw new Error("Invalid payment methods response.")
    }

    return {
        paymentMethods: result.paymentMethods as CustomerPaymentMethodSummary[],
        ...(subscriptionId ? { subscriptionPaymentMethodId: subscriptionPaymentMethodId as string | null } : {}),
    }
}

export async function downloadLicenseFile(licenseId: string, request: typeof fetch = fetch) {
    const response = await request("/api/crater/licenses/export", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: licenseId }),
    })
    if (!response.ok) throw new Error("License export failed.")

    const file = await response.blob()
    const fileName = response.headers.get("x-license-filename")?.trim() || "code0-license.czlc"
    const fileUrl = URL.createObjectURL(file)
    const download = document.createElement("a")
    download.href = fileUrl
    download.download = fileName
    document.body.append(download)
    download.click()
    download.remove()
    window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1_000)
}
