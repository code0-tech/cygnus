"use client"

import { createLicenseDashboardDataKey, fetchLicenseDashboard } from "@/lib/licenses/client"
import { createLicenseDashboardLoginPath } from "@/lib/licenses/routes"
import { EMPTY_LICENSE_DASHBOARD_DATA, type LicenseDashboardCustomerAddress, type LicenseDashboardData, type LicenseDashboardLicense } from "@/lib/licenses/types"
import { deriveLicenseStatus } from "@/lib/licenses/dashboardMapper"
import { type AwaitedPayment, getPaymentPollDelay, isAwaitedPaymentSettled, PAYMENT_POLL_MAX_DURATION_MS } from "@/lib/licenses/paymentConfirmation"
import type { DashboardSubscriptionStatus, SubscriptionPendingUpdate } from "@/lib/licenses/types"
import { usePathname } from "next/navigation"
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"

const FOCUS_REFRESH_STALE_MS = 5 * 60_000

interface LicenseDataContextValue extends LicenseDashboardData {
    awaitPayment: (payment: AwaitedPayment) => void
    awaitingPayment: AwaitedPayment | null
    error: string | null
    isLoading: boolean
    isNotFound: boolean
    isRefreshing: boolean
    isSidebarLoading: boolean
    loadingMore: "customers" | "invoices" | "licenses" | null
    loadMore: (resource: "customers" | "invoices" | "licenses") => Promise<void>
    notice: LicenseDataNotice | null
    reload: () => void
    removeCustomer: (id: string) => void
    sidebarLicenses: LicenseDashboardLicense[]
    updateCustomer: (id: string, values: { address?: LicenseDashboardCustomerAddress; email?: string; name?: string; phone?: string }) => void
    updateLicense: (
        id: string,
        values: {
            aiTokens?: number
            canceledAt?: string | null
            cancelAt?: string | null
            namespaceId?: string | null
            namespaceName?: string | null
            immediateCancellationAvailable?: boolean
            immediateCancellationUntil?: string
            paymentPeriod?: string
            plan?: string
            pendingUpdate?: SubscriptionPendingUpdate | null
            subscriptionStatus?: DashboardSubscriptionStatus
            updatedAt?: string
            workflowExecutions?: number
        }
    ) => void
}

export interface LicenseDataNotice {
    id: number
    message: string
}

const LicenseDataContext = createContext<LicenseDataContextValue | null>(null)

type PaginatedResource = "customers" | "invoices" | "licenses"

function mergeById<T extends { id: string }>(current: T[], incoming: T[]) {
    const merged = new Map(current.map((item) => [item.id, item]))
    for (const item of incoming) merged.set(item.id, item)
    return [...merged.values()]
}

function mergeLicensePages(current: LicenseDashboardLicense[], incoming: LicenseDashboardLicense[]) {
    const merged = new Map(current.map((license) => [license.id, license]))
    for (const license of incoming) {
        const existing = merged.get(license.id)
        merged.set(license.id, existing ? { ...existing, ...license, invoices: mergeById(existing.invoices ?? [], license.invoices ?? []) } : license)
    }
    return [...merged.values()]
}

function createDashboardLoginPath() {
    return createLicenseDashboardLoginPath(`${window.location.pathname}${window.location.search}`)
}

export function LicenseDataProvider({ children, loadError, sessionError }: { children: ReactNode; loadError: string; sessionError: string }) {
    const dataKey = createLicenseDashboardDataKey(usePathname())
    const loadedDataKeyRef = useRef<string | null>(null)
    const lastRequestStartedAtRef = useRef(0)
    const requestIdRef = useRef(0)
    const requestInFlightRef = useRef(false)
    const queuedReloadRef = useRef(false)
    // The sidebar navigation pages through every subscription of the customer on the server, so it is loaded once and
    // kept across route changes. reload() bumps the requested version; the navigation is requested again until a
    // response for that version arrives, which also covers aborted requests and reloads queued behind a running one.
    const requestedNavigationVersionRef = useRef(0)
    const loadedNavigationVersionRef = useRef<number | null>(null)
    const [navigationLicenses, setNavigationLicenses] = useState<LicenseDashboardLicense[] | null>(null)
    const [data, setData] = useState<LicenseDashboardData>(EMPTY_LICENSE_DASHBOARD_DATA)
    const [hasLoadedOnce, setHasLoadedOnce] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [isRefreshing, setIsRefreshing] = useState(false)
    const [loadingMore, setLoadingMore] = useState<PaginatedResource | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [isNotFound, setIsNotFound] = useState(false)
    const [notice, setNotice] = useState<LicenseDataNotice | null>(null)
    const noticeIdRef = useRef(0)
    const reportNotice = useCallback((message: string) => setNotice({ id: ++noticeIdRef.current, message }), [])
    const [needsLogin, setNeedsLogin] = useState(false)
    const [reloadKey, setReloadKey] = useState(0)
    const [paymentPoll, setPaymentPoll] = useState<{ attempt: number; payment: AwaitedPayment; startedAt: number } | null>(null)
    const reload = useCallback(() => {
        requestedNavigationVersionRef.current += 1
        if (requestInFlightRef.current) {
            queuedReloadRef.current = true
            return
        }

        setReloadKey((current) => current + 1)
    }, [])

    const awaitPayment = useCallback(
        (payment: AwaitedPayment) => {
            setPaymentPoll({ attempt: 0, payment, startedAt: Date.now() })
            reload()
        },
        [reload]
    )

    const updateCustomer = useCallback<LicenseDataContextValue["updateCustomer"]>((id, values) => {
        const renameLicense = (license: LicenseDashboardLicense) => (license.customerId === id ? { ...license, customerName: values.name || values.email || id } : license)
        setData((current) => ({
            ...current,
            customers: current.customers.map((customer) => (customer.id === id ? { ...customer, ...values } : customer)),
            licenses: current.licenses.map(renameLicense),
        }))
        setNavigationLicenses((current) => current?.map(renameLicense) ?? null)
    }, [])

    // Drops a deleted customer at once, so pages that forward to the first customer do not lead back to it.
    const removeCustomer = useCallback<LicenseDataContextValue["removeCustomer"]>((id) => {
        setData((current) => ({
            ...current,
            customers: current.customers.filter((customer) => customer.id !== id),
            licenses: current.licenses.filter((license) => license.customerId !== id),
        }))
        setNavigationLicenses((current) => current?.filter((license) => license.customerId !== id) ?? null)
    }, [])

    const updateLicense = useCallback<LicenseDataContextValue["updateLicense"]>((id, values) => {
        const { canceledAt, cancelAt, ...rest } = values
        const patch: Partial<LicenseDashboardLicense> = {
            ...rest,
            ...("cancelAt" in values ? { cancelAt: cancelAt ?? undefined } : {}),
            ...("canceledAt" in values ? { canceledAt: canceledAt ?? undefined } : {}),
        }
        const applyPatch = (license: LicenseDashboardLicense) =>
            license.id === id ? { ...license, ...patch, ...(values.subscriptionStatus ? { status: deriveLicenseStatus(values.subscriptionStatus, Boolean(license.licenseId)) } : {}) } : license
        setData((current) => ({ ...current, licenses: current.licenses.map(applyPatch) }))
        setNavigationLicenses((current) => current?.map(applyPatch) ?? null)
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        const requestId = ++requestIdRef.current
        requestInFlightRef.current = true
        lastRequestStartedAtRef.current = Date.now()
        const isInitialDataLoad = loadedDataKeyRef.current !== dataKey
        setError(null)
        setIsNotFound(false)
        if (isInitialDataLoad) setIsLoading(true)
        else setIsRefreshing(true)
        const currentUrl = new URL(window.location.href)
        const loginFailed = currentUrl.searchParams.get("authError") === "session"
        let redirectingToLogin = false

        if (
            currentUrl.searchParams.has("authError") ||
            currentUrl.searchParams.has("token") ||
            currentUrl.searchParams.has("setup_intent") ||
            currentUrl.searchParams.has("setup_intent_client_secret") ||
            currentUrl.searchParams.has("redirect_status")
        ) {
            const sanitizedUrl = new URL(currentUrl)
            sanitizedUrl.searchParams.delete("authError")
            sanitizedUrl.searchParams.delete("token")
            sanitizedUrl.searchParams.delete("setup_intent")
            sanitizedUrl.searchParams.delete("setup_intent_client_secret")
            sanitizedUrl.searchParams.delete("redirect_status")
            window.history.replaceState(window.history.state, "", sanitizedUrl.toString())
        }

        const navigationVersion = requestedNavigationVersionRef.current
        const includeNavigation = loadedNavigationVersionRef.current !== navigationVersion

        void fetchLicenseDashboard(dataKey, { includeNavigation, origin: currentUrl.origin, signal: controller.signal })
            .then(({ data: nextData, status }) => {
                if (status === 401 || status === 403) {
                    setNeedsLogin(true)
                    if (loginFailed) {
                        setError(sessionError)
                        return null
                    }
                    redirectingToLogin = true
                    window.location.replace(createDashboardLoginPath())
                    return null
                }
                if (status === 404) {
                    setNeedsLogin(false)
                    setIsNotFound(true)
                    return null
                }
                if (!nextData) throw new Error(loadError)
                setNeedsLogin(false)
                const { navigationLicenses: nextNavigationLicenses, ...nextViewData } = nextData
                setData(nextViewData)
                if (includeNavigation && nextNavigationLicenses) {
                    setNavigationLicenses(nextNavigationLicenses)
                    loadedNavigationVersionRef.current = navigationVersion
                }
                setHasLoadedOnce(true)
                loadedDataKeyRef.current = dataKey
            })
            .catch((error: unknown) => {
                if (error instanceof DOMException && error.name === "AbortError") return
                console.error(loadError, error)
                // A failed refresh of the route that is already on screen keeps its data; only a route without data
                // is replaced by the error.
                if (loadedDataKeyRef.current === dataKey) reportNotice(loadError)
                else setError(loadError)
            })
            .finally(() => {
                if (requestId !== requestIdRef.current) return

                requestInFlightRef.current = false
                if (controller.signal.aborted || redirectingToLogin) return

                setIsLoading(false)
                setIsRefreshing(false)
                if (queuedReloadRef.current) {
                    queuedReloadRef.current = false
                    setReloadKey((current) => current + 1)
                }
            })

        return () => controller.abort()
    }, [dataKey, loadError, reloadKey, reportNotice, sessionError])

    const loadMore = useCallback(
        async (resource: PaginatedResource) => {
            const pageInfo = data.pagination?.[resource]
            if (loadingMore || !pageInfo?.hasNextPage || !pageInfo.endCursor) return

            setLoadingMore(resource)
            try {
                const { data: nextData, status } = await fetchLicenseDashboard(dataKey, {
                    origin: window.location.origin,
                    pagination: { cursor: pageInfo.endCursor, resource },
                })
                if (status === 401 || status === 403) {
                    setNeedsLogin(true)
                    window.location.replace(createDashboardLoginPath())
                    return
                }
                if (!nextData) throw new Error(loadError)
                setData((current) => ({
                    customers: mergeById(current.customers, nextData.customers),
                    licenses: mergeLicensePages(current.licenses, nextData.licenses),
                    pagination: { ...current.pagination, ...nextData.pagination },
                }))
            } catch (error) {
                console.error(loadError, error)
                reportNotice(loadError)
            } finally {
                setLoadingMore(null)
            }
        },
        [data.pagination, dataKey, loadError, loadingMore, reportNotice]
    )

    useEffect(() => {
        if (!paymentPoll || isLoading || isRefreshing) return
        if (isAwaitedPaymentSettled(data.licenses, paymentPoll.payment) || Date.now() - paymentPoll.startedAt >= PAYMENT_POLL_MAX_DURATION_MS) {
            setPaymentPoll(null)
            return
        }

        const timer = window.setTimeout(() => {
            setPaymentPoll((current) => (current ? { ...current, attempt: current.attempt + 1 } : current))
            reload()
        }, getPaymentPollDelay(paymentPoll.attempt))
        return () => window.clearTimeout(timer)
    }, [data.licenses, isLoading, isRefreshing, paymentPoll, reload])

    useEffect(() => {
        const refreshWhenStale = () => {
            if (document.visibilityState !== "visible" || Date.now() - lastRequestStartedAtRef.current < FOCUS_REFRESH_STALE_MS) return
            reload()
        }
        window.addEventListener("focus", refreshWhenStale)
        document.addEventListener("visibilitychange", refreshWhenStale)

        return () => {
            window.removeEventListener("focus", refreshWhenStale)
            document.removeEventListener("visibilitychange", refreshWhenStale)
        }
    }, [reload])

    const sidebarLicenses = useMemo(() => (navigationLicenses ? mergeLicensePages(navigationLicenses, data.licenses) : data.licenses), [data.licenses, navigationLicenses])
    const awaitingPayment = paymentPoll?.payment ?? null
    const isSidebarLoading = (isLoading || needsLogin) && !hasLoadedOnce

    const value = useMemo<LicenseDataContextValue>(
        () => ({
            ...data,
            awaitPayment,
            awaitingPayment,
            error,
            isLoading,
            isNotFound,
            isRefreshing,
            isSidebarLoading,
            loadingMore,
            loadMore,
            notice,
            reload,
            removeCustomer,
            navigationLicenses: navigationLicenses ?? undefined,
            sidebarLicenses,
            updateCustomer,
            updateLicense,
        }),
        [
            awaitPayment,
            awaitingPayment,
            data,
            error,
            isLoading,
            isNotFound,
            isRefreshing,
            isSidebarLoading,
            loadMore,
            loadingMore,
            navigationLicenses,
            notice,
            reload,
            removeCustomer,
            sidebarLicenses,
            updateCustomer,
            updateLicense,
        ]
    )

    return <LicenseDataContext.Provider value={value}>{children}</LicenseDataContext.Provider>
}

export function useLicenseData() {
    const context = useContext(LicenseDataContext)
    if (!context) throw new Error("useLicenseData must be used inside LicenseDataProvider.")
    return context
}
