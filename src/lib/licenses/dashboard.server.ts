import { createApolloClient } from "@/lib/apolloClient"
import { isCustomerId, isSubscriptionId } from "@/lib/crater/request"
import { byMostRecentlyUpdated, mapCustomer, mapPageInfo, mapSubscription, mapUserData } from "@/lib/licenses/dashboardMapper"
import { CUSTOMER_LICENSE_PAGE, CUSTOMER_NAVIGATION_PAGE, LICENSE_CUSTOMER_DETAIL, LICENSE_DASHBOARD, LICENSE_DETAIL_SUBSCRIPTION } from "@/lib/licenses/dashboardQueries.server"
import { handleLookupError } from "@/lib/licenses/snapshotLookup.server"
import type { LicenseDashboardData, LicenseDashboardLicense } from "@/lib/licenses/types"
import type { Customer, QuerySubscriptionArgs } from "@code0-tech/crater-graphql-types"

export type LicenseDashboardLoadResult = { data: LicenseDashboardData; status: 200 } | { error: string; status: 400 | 401 | 404 | 502 }

function readCursor(requestUrl: URL, name: string) {
    const value = requestUrl.searchParams.get(name)?.trim()
    if (!value) return null
    return value.length <= 2_048 ? value : undefined
}

function appendNavigationLicenses(target: LicenseDashboardLicense[], customer: Customer) {
    for (const subscription of customer.subscriptions?.edges ?? []) {
        if (!subscription?.node) continue
        const mappedLicense = mapSubscription(subscription.node, customer)
        if (mappedLicense && !target.some((candidate) => candidate.id === mappedLicense.id)) target.push(mappedLicense)
    }
}

async function appendRemainingLicenses(client: ReturnType<typeof createApolloClient>, target: LicenseDashboardLicense[], customer: Customer) {
    const seenCursors = new Set<string>()
    let pageInfo = mapPageInfo(customer.subscriptions?.pageInfo)

    while (pageInfo.hasNextPage) {
        if (!pageInfo.endCursor || seenCursors.has(pageInfo.endCursor)) throw new Error("Crater returned an invalid license pagination cursor.")
        seenCursors.add(pageInfo.endCursor)

        const result = await client.query({
            query: CUSTOMER_LICENSE_PAGE,
            variables: { licenseAfter: pageInfo.endCursor },
            fetchPolicy: "no-cache",
        })
        const nextPage = result.data?.currentUser?.customer
        if (!nextPage || nextPage.id !== customer.id) throw new Error("Crater returned an invalid customer while paginating licenses.")

        appendNavigationLicenses(target, nextPage)
        pageInfo = mapPageInfo(nextPage.subscriptions?.pageInfo)
    }
}

/** Every license of the user's customer for the sidebar, plus that customer's id (`null` before customersCreate). */
async function collectNavigationLicenses(client: ReturnType<typeof createApolloClient>) {
    const navigationLicenses: LicenseDashboardLicense[] = []
    const result = await client.query({ query: CUSTOMER_NAVIGATION_PAGE, fetchPolicy: "no-cache" })
    const currentUser = result.data?.currentUser
    if (!currentUser) return { status: "unauthenticated" as const }

    const customer = currentUser.customer
    if (customer?.id) {
        appendNavigationLicenses(navigationLicenses, customer)
        await appendRemainingLicenses(client, navigationLicenses, customer)
    }

    navigationLicenses.sort(byMostRecentlyUpdated)
    return { status: "collected" as const, customerId: customer?.id ?? null, navigationLicenses }
}

async function loadLicenseDetail(client: ReturnType<typeof createApolloClient>, customerId: string, subscriptionId: QuerySubscriptionArgs["id"], invoiceAfter: string | null) {
    const result = await client.query({
        query: LICENSE_DETAIL_SUBSCRIPTION,
        variables: { id: subscriptionId, ...(invoiceAfter ? { invoiceAfter } : {}) },
        fetchPolicy: "no-cache",
    }).catch(handleLookupError)
    if (!result?.data?.currentUser) return { status: "unauthenticated" as const }
    const customer = result.data.currentUser.customer
    const subscription = result.data.subscription
    if (customer?.id !== customerId || !subscription) return { status: "missing" as const }
    return { status: "found" as const, customer, subscription }
}

const LICENSE_DASHBOARD_VIEWS = ["dashboard", "customer", "license"] as const
type LicenseDashboardView = (typeof LICENSE_DASHBOARD_VIEWS)[number]

function isLicenseDashboardView(value: string): value is LicenseDashboardView {
    return (LICENSE_DASHBOARD_VIEWS as readonly string[]).includes(value)
}

type ViewRequest =
    | { view: "dashboard" }
    | { view: "customer"; licenseAfter: string | null }
    | { view: "license"; customerId: string; subscriptionId: QuerySubscriptionArgs["id"]; invoiceAfter: string | null }

async function requestView(client: ReturnType<typeof createApolloClient>, request: ViewRequest) {
    const { view } = request
    if (view === "license") {
        return { view, licenseLookup: await loadLicenseDetail(client, request.customerId, request.subscriptionId, request.invoiceAfter) }
    }
    if (view === "dashboard") {
        const result = await client.query({ query: LICENSE_DASHBOARD, fetchPolicy: "no-cache" })
        return { view, currentUser: result.data?.currentUser }
    }
    const result = await client.query({
        query: LICENSE_CUSTOMER_DETAIL,
        variables: { ...(request.licenseAfter ? { licenseAfter: request.licenseAfter } : {}) },
        fetchPolicy: "no-cache",
    })
    return { view, currentUser: result.data?.currentUser }
}

export async function loadLicenseDashboardData(requestUrl: URL, sessionToken: string): Promise<LicenseDashboardLoadResult> {
    const view = requestUrl.searchParams.get("view") ?? "dashboard"
    const customerId = requestUrl.searchParams.get("customerId") ?? ""
    const licenseId = requestUrl.searchParams.get("licenseId") ?? ""
    const licenseAfter = readCursor(requestUrl, "licenseAfter")
    const invoiceAfter = readCursor(requestUrl, "invoiceAfter")
    const includeNavigation = requestUrl.searchParams.get("includeNavigation") !== "false"

    if (!isLicenseDashboardView(view)) {
        return { error: "view must be dashboard, customer, or license.", status: 400 }
    }
    if (view !== "dashboard" && !isCustomerId(customerId)) return { error: "A valid Crater customer id is required.", status: 400 }
    if (licenseAfter === undefined || invoiceAfter === undefined) {
        return { error: "The pagination cursor is invalid.", status: 400 }
    }

    let request: ViewRequest
    if (view === "license") {
        if (!isSubscriptionId(licenseId)) return { error: "A valid Crater subscription id is required.", status: 400 }
        request = { view, customerId, subscriptionId: licenseId, invoiceAfter }
    } else {
        request = view === "customer" ? { view, licenseAfter } : { view }
    }

    const client = createApolloClient(sessionToken)

    const [navigationLookup, viewData] = await Promise.all([
        includeNavigation ? collectNavigationLicenses(client) : null,
        requestView(client, request),
    ])

    let navigationLicenses: LicenseDashboardLicense[] | undefined

    if (navigationLookup) {
        if (navigationLookup.status === "unauthenticated") return { error: "The Crater session has no authenticated user.", status: 401 }
        navigationLicenses = navigationLookup.navigationLicenses
        if (view !== "dashboard" && navigationLookup.customerId !== customerId) return { error: "The requested customer was not found.", status: 404 }
    }

    if (viewData.view === "dashboard") {
        const currentUser = viewData.currentUser
        if (!currentUser) return { error: "The Crater session has no authenticated user.", status: 401 }

        const data = mapUserData(currentUser)
        return {
            data: {
                ...data,
                ...(navigationLicenses ? { navigationLicenses } : {}),

                pagination: { customers: mapPageInfo(null, data.customers.length) },
            },
            status: 200,
        }
    }

    if (viewData.view === "license") {
        const licenseLookup = viewData.licenseLookup
        if (licenseLookup.status === "unauthenticated") return { error: "The Crater session has no authenticated user.", status: 401 }
        if (licenseLookup.status === "missing") return { error: "The requested license was not found.", status: 404 }

        const mappedCustomer = mapCustomer(licenseLookup.customer)
        const mappedLicense = mapSubscription(licenseLookup.subscription, licenseLookup.customer)
        if (!mappedCustomer || !mappedLicense) return { error: "Crater returned incomplete license data.", status: 502 }
        if (navigationLicenses && !navigationLicenses.some((candidate) => candidate.id === mappedLicense.id)) {
            navigationLicenses.push(mappedLicense)
            navigationLicenses.sort(byMostRecentlyUpdated)
        }

        return {
            data: {
                customers: [mappedCustomer],
                licenses: [mappedLicense],
                ...(navigationLicenses ? { navigationLicenses } : {}),
                pagination: {
                    invoices: mapPageInfo(licenseLookup.subscription.currentLicense?.invoices?.pageInfo, licenseLookup.subscription.currentLicense?.invoices?.count),
                },
            },
            status: 200,
        }
    }

    const detailUser = viewData.currentUser
    if (!detailUser) return { error: "The Crater session has no authenticated user.", status: 401 }

    const detailData = mapUserData(detailUser)
    if (detailData.customers[0]?.id !== customerId) return { error: "The requested customer was not found.", status: 404 }

    const detailCustomer = detailUser.customer
    return {
        data: {
            ...detailData,
            ...(navigationLicenses ? { navigationLicenses } : {}),
            pagination: { licenses: mapPageInfo(detailCustomer?.subscriptions?.pageInfo, detailCustomer?.subscriptions?.count) },
        },
        status: 200,
    }
}
