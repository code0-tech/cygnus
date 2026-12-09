import { createApolloClient } from "@/lib/apolloClient"
import { isCustomerId, isSubscriptionId } from "@/lib/crater/request"
import { byMostRecentlyUpdated, mapCustomer, mapPageInfo, mapSubscription, mapUserData } from "@/lib/licenses/dashboardMapper"
import { CUSTOMER_LICENSE_PAGE, CUSTOMER_NAVIGATION_PAGE, LICENSE_CUSTOMER_DETAIL, LICENSE_DASHBOARD, LICENSE_DETAIL_SUBSCRIPTION } from "@/lib/licenses/dashboardQueries.server"
import { locateSubscriptionCursor } from "@/lib/licenses/snapshotLookup.server"
import type { LicenseDashboardData, LicenseDashboardLicense } from "@/lib/licenses/types"
import type { Customer } from "@code0-tech/crater-graphql-types"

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

// Subscriptions are ordered by `updated_at DESC`, so one that changes between locating its cursor and loading it can
// shift position. One fresh attempt covers that race; a second mismatch is treated as an inconsistent Crater response.
const LICENSE_DETAIL_ATTEMPTS = 2

/**
 * Loads one subscription for the license detail view in two steps: page through ids and cursors only, then request
 * the heavy fields (usage from Sagittarius, invoices) with `subscriptions(first: 1, after:)` for that subscription alone.
 */
async function loadLicenseDetail(client: ReturnType<typeof createApolloClient>, customerId: string, subscriptionId: string, invoiceAfter: string | null) {
    for (let attempt = 1; attempt <= LICENSE_DETAIL_ATTEMPTS; attempt += 1) {
        const position = await locateSubscriptionCursor(client, customerId, subscriptionId)
        if (position.status !== "found") return position

        const result = await client.query({
            query: LICENSE_DETAIL_SUBSCRIPTION,
            variables: {
                ...(position.subscriptionAfter ? { subscriptionAfter: position.subscriptionAfter } : {}),
                ...(invoiceAfter ? { invoiceAfter } : {}),
            },
            fetchPolicy: "no-cache",
        })
        const currentUser = result.data?.currentUser
        if (!currentUser) return { status: "unauthenticated" as const }
        const customer = currentUser.customer
        if (!customer || customer.id !== customerId) return { status: "missing" as const }

        const subscription = customer.subscriptions?.nodes?.[0]
        if (subscription?.id === subscriptionId) return { status: "found" as const, customer, subscription }
    }
    throw new Error("Crater returned a different subscription while loading a license detail.")
}

const LICENSE_DASHBOARD_VIEWS = ["dashboard", "customer", "license"] as const
type LicenseDashboardView = (typeof LICENSE_DASHBOARD_VIEWS)[number]

function isLicenseDashboardView(value: string): value is LicenseDashboardView {
    return (LICENSE_DASHBOARD_VIEWS as readonly string[]).includes(value)
}

type ViewRequest = { customerId: string; licenseId: string; licenseAfter: string | null; invoiceAfter: string | null }

/** The Crater data of the requested view. Independent of the sidebar lookup, so both can be requested together. */
async function requestView(client: ReturnType<typeof createApolloClient>, view: LicenseDashboardView, { customerId, licenseId, licenseAfter, invoiceAfter }: ViewRequest) {
    if (view === "license") {
        return { view, licenseLookup: await loadLicenseDetail(client, customerId, licenseId, invoiceAfter) }
    }
    if (view === "dashboard") {
        const result = await client.query({ query: LICENSE_DASHBOARD, fetchPolicy: "no-cache" })
        return { view, currentUser: result.data?.currentUser }
    }
    const result = await client.query({
        query: LICENSE_CUSTOMER_DETAIL,
        variables: { ...(licenseAfter ? { licenseAfter } : {}) },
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
    if (view === "license" && !isSubscriptionId(licenseId)) return { error: "A valid Crater subscription id is required.", status: 400 }
    if (licenseAfter === undefined || invoiceAfter === undefined) {
        return { error: "The pagination cursor is invalid.", status: 400 }
    }

    const client = createApolloClient(sessionToken)

    let navigationLookup: Awaited<ReturnType<typeof collectNavigationLicenses>> | null = null
    let viewData: Awaited<ReturnType<typeof requestView>>

    if (view === "dashboard") {
        // The dashboard and sidebar are independent. Start them together; pagination within the sidebar remains
        // sequential because each Crater page supplies the next cursor.
        const [dashboardNavigation, dashboardView] = await Promise.all([
            includeNavigation ? collectNavigationLicenses(client) : Promise.resolve(null),
            requestView(client, view, { customerId, licenseId, licenseAfter, invoiceAfter }),
        ])
        navigationLookup = dashboardNavigation
        viewData = dashboardView
    } else {
        // For customer and license views, authenticate and authorize against the user's own customer before issuing
        // any detail query for the requested ID.
        navigationLookup = includeNavigation ? await collectNavigationLicenses(client) : null
        if (navigationLookup?.status === "unauthenticated") return { error: "The Crater session has no authenticated user.", status: 401 }
        if (navigationLookup && navigationLookup.customerId !== customerId) return { error: "The requested customer was not found.", status: 404 }
        viewData = await requestView(client, view, { customerId, licenseId, licenseAfter, invoiceAfter })
    }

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
