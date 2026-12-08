"use client"

import { parseCheckoutCompletionStatus, type CheckoutCompletionStatus, type CheckoutReceipt } from "@/lib/checkout/completionStatus"
import { formatLongDate } from "@/lib/formatters"
import { checkoutFetch, getCheckoutCompletionStatus, getCheckoutStatusPollDelay, hasCheckoutStatusPollingExpired } from "@/lib/checkout/client"
import { LinkButton } from "@/components/ui/LinkButton"
import { ButtonLoader, Loader } from "@/components/ui/Loader"
import { CheckoutPricingOverview } from "@/components/checkout/summary/CheckoutPricingOverview"
import { CheckoutConfetti } from "@/components/checkout/success/CheckoutConfetti"
import { claimCheckoutCelebration } from "@/lib/checkout/checkoutCelebration"
import { clearCheckoutContactDraft } from "@/lib/checkout/checkoutDraft"
import { clearCheckoutReturnQuery, readCheckoutReturnQuery } from "@/lib/checkout/checkoutReturn"
import type { CheckoutData, SubscriptionConfigData } from "@/lib/cms"
import { type AppLocale, getIntlLocale } from "@/lib/i18n"
import { downloadLicenseFile } from "@/lib/licenses/client"
import type { SubscriptionPlan } from "@/lib/subscription/types"
import type { CheckoutPackages } from "@/lib/subscription/usagePackages"
import { Alert, Button, Card } from "@code0-tech/pictor"
import { IconCloud, IconDownload, IconX } from "@tabler/icons-react"
import { AnimatePresence, m as motion, useReducedMotion, type Variants } from "motion/react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

type SuccessContent = CheckoutData["success"]
type CheckoutStatus = CheckoutCompletionStatus["state"] | "LOADING" | "DELAYED" | "ERROR" | "INVALID" | "ABANDONED"

interface CheckoutSuccessStatusProps {
    checkoutSearchParams: string
    content: SuccessContent
    errorMessage: string
    locale: AppLocale
    planQuantities?: CheckoutPackages["planQuantities"] | null
    pricingContent: CheckoutData["summary"]
    sculptorUrl?: string | null
    sessionId: string
    subscriptionConfig: SubscriptionConfigData
}

interface CheckoutSuccessStatusViewProps extends Omit<CheckoutSuccessStatusProps, "checkoutSearchParams" | "sessionId"> {
    status: CheckoutStatus
    celebrate: boolean
    checkoutRetryHref: string
    completion: CheckoutCompletionStatus | null
    isGuestCheckout: boolean
    isDownloadingLicense: boolean
    licenseDownloadError: boolean
    onDownloadLicense: () => void
    onRetry: () => void
}

const SETTLED_STATES = new Set<string>(["FULFILLMENT_PENDING", "READY"])
// Stripe only sends the user here after leaving the payment step. A session that is still open on a
// repeated check was abandoned (e.g. a cancelled PayPal/Klarna redirect), so the user belongs back in checkout.
const ABANDONED_CHECKOUT_PENDING_CHECKS = 2
type RevealStep = 1 | 2 | 3
const REVEAL_STEP_DELAY: Record<RevealStep, number> = { 1: 0.15, 2: 0.3, 3: 0.45 }

/** The check mark is drawn along its stroke once the icon has scaled in. */
function DrawnCheck({ reducedMotion }: { reducedMotion: boolean }) {
    return (
        <svg aria-hidden="true" width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <motion.path
                d="M5 12l5 5l10 -10"
                initial={{ pathLength: reducedMotion ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: reducedMotion ? 0 : 0.2, duration: reducedMotion ? 0 : 0.4, ease: [0.65, 0, 0.35, 1] }}
            />
        </svg>
    )
}

/** "Visa •••• 4242"; non-card methods without a brand fall back to their Stripe type ("sepa debit •••• 3000"). */
function formatReceiptPaymentMethod(method: NonNullable<CheckoutReceipt["paymentMethod"]>) {
    const brand = method.brand ? method.brand.charAt(0).toUpperCase() + method.brand.slice(1) : null
    const label = brand ?? method.type?.replaceAll("_", " ") ?? null
    return [label, method.last4 ? `•••• ${method.last4}` : null].filter(Boolean).join(" ") || null
}

function formatReceiptDate(value: string | null, locale: AppLocale) {
    if (!value) return null
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? null : formatLongDate(date, locale)
}

function CheckoutReceiptDetails({ content, locale, receipt }: { content: SuccessContent; locale: AppLocale; receipt: CheckoutReceipt }) {
    const rows = [
        { label: content.invoiceNumberLabel, value: receipt.invoiceNumber },
        { label: content.purchaseDateLabel, value: formatReceiptDate(receipt.purchasedAt, locale) },
        { label: content.paymentMethodLabel, value: receipt.paymentMethod ? formatReceiptPaymentMethod(receipt.paymentMethod) : null },
        { label: content.receiptEmailLabel, value: receipt.receiptEmail },
        { label: content.nextBillingDateLabel, value: formatReceiptDate(receipt.nextBillingAt, locale) },
    ].filter((row): row is { label: string; value: string } => Boolean(row.value))
    if (rows.length === 0) return null

    return (
        <Card className="bg-light! p-4!">
            <dl className="flex flex-col gap-2">
                {rows.map((row) => (
                    <div key={row.label} className="flex items-start justify-between gap-4 text-sm">
                        <dt className="min-w-0 text-secondary">{row.label}</dt>
                        <dd className="min-w-0 break-all text-right tabular-nums text-white">{row.value}</dd>
                    </div>
                ))}
            </dl>
        </Card>
    )
}

/** "Questions? support@…" */
function CheckoutSupportLine({ content }: { content: SuccessContent }) {
    return (
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-tertiary">
            <span>{content.supportText}</span>
            <a href={`mailto:${content.supportEmail}`} className="text-secondary underline underline-offset-2 transition-colors hover:text-brand">
                {content.supportEmail}
            </a>
        </p>
    )
}

// LinkButton draws its hover underline as a background on the label; a link styled as a button must not get it.
const LINK_BUTTON_CLASS_NAME = "button button--secondary button--xs [&>span]:bg-none!"

export function CheckoutSuccessStatus({ checkoutSearchParams, content, errorMessage, locale, planQuantities, pricingContent, sculptorUrl, sessionId, subscriptionConfig }: CheckoutSuccessStatusProps) {
    const isGuestCheckout = new URLSearchParams(checkoutSearchParams).has("guestCheckout")
    const router = useRouter()
    const [status, setStatus] = useState<CheckoutStatus>("LOADING")
    const [completion, setCompletion] = useState<CheckoutCompletionStatus | null>(null)
    const [attempt, setAttempt] = useState(0)
    const [isDownloadingLicense, setIsDownloadingLicense] = useState(false)
    const [licenseDownloadError, setLicenseDownloadError] = useState(false)
    const pollAttemptRef = useRef(0)
    const checkoutPendingChecksRef = useRef(0)
    const pollingStartedAtRef = useRef(Date.now())
    const pollTimeoutRef = useRef<number | null>(null)
    // The return URL carries no configuration; the checkout saved it for this session before confirming. Storage only
    // exists in the browser, so it is read after mounting.
    const [checkoutReturnQuery, setCheckoutReturnQuery] = useState<string | null>(null)
    useEffect(() => setCheckoutReturnQuery(readCheckoutReturnQuery(sessionId, isGuestCheckout)), [isGuestCheckout, sessionId])
    const [celebrate, setCelebrate] = useState(false)
    useEffect(() => {
        if (status === "READY" && claimCheckoutCelebration(sessionId)) setCelebrate(true)
    }, [sessionId, status])

    const checkStatus = useCallback(
        async (signal: AbortSignal) => {
            const { body, ok } = await getCheckoutCompletionStatus(sessionId, signal)

            if (!ok) {
                const errorCode = body && typeof body === "object" && "errorCode" in body ? body.errorCode : undefined
                if (errorCode === "INVALID_CHECKOUT_STATUS_SESSION") {
                    setStatus("INVALID")
                    return
                }
                throw new Error("Could not check the checkout completion status.")
            }

            const nextCompletion = parseCheckoutCompletionStatus(body)
            if (!nextCompletion) throw new Error("Crater returned an invalid checkout completion status.")

            setCompletion(nextCompletion)
            setStatus(nextCompletion.state)
            if (SETTLED_STATES.has(nextCompletion.state)) {
                clearCheckoutContactDraft()
                clearCheckoutReturnQuery(isGuestCheckout)
            }

            if (nextCompletion.state === "CHECKOUT_PENDING") {
                checkoutPendingChecksRef.current += 1
                if (checkoutPendingChecksRef.current >= ABANDONED_CHECKOUT_PENDING_CHECKS) {
                    setStatus("ABANDONED")
                    return
                }
            }

            if (nextCompletion.state === "CHECKOUT_PENDING" || nextCompletion.state === "PAYMENT_PENDING" || nextCompletion.state === "FULFILLMENT_PENDING") {
                if (hasCheckoutStatusPollingExpired(pollingStartedAtRef.current, Date.now())) {
                    setStatus("DELAYED")
                    return
                }

                const delay = getCheckoutStatusPollDelay(pollAttemptRef.current)
                pollAttemptRef.current += 1
                pollTimeoutRef.current = window.setTimeout(() => setAttempt((current) => current + 1), delay)
            }
        },
        [isGuestCheckout, sessionId]
    )

    useEffect(() => {
        if (status === "READY" || status === "FAILED" || status === "INVALID" || status === "ABANDONED") return
        const controller = new AbortController()

        void checkStatus(controller.signal).catch((error: unknown) => {
            if (error instanceof DOMException && error.name === "AbortError") return
            setStatus("ERROR")
        })

        return () => {
            controller.abort()
            if (pollTimeoutRef.current !== null) window.clearTimeout(pollTimeoutRef.current)
        }
    }, [attempt, checkStatus])

    useEffect(() => {
        if (status !== "FAILED" && status !== "ABANDONED") return

        // Without the saved configuration (another tab, cleared storage) the plan has to be chosen again.
        const returnQuery = readCheckoutReturnQuery(sessionId, isGuestCheckout)
        if (returnQuery === null) {
            router.replace(`/${locale}/subscription`)
            return
        }
        const nextParams = new URLSearchParams(returnQuery)
        if (status === "FAILED") nextParams.set("paymentFailed", "1")
        router.replace(`/${locale}/checkout?${nextParams.toString()}`)
    }, [isGuestCheckout, locale, router, sessionId, status])

    const downloadSelfHostedLicense = async () => {
        if (!completion?.licenseId || isDownloadingLicense) return

        setIsDownloadingLicense(true)
        setLicenseDownloadError(false)
        try {
            await downloadLicenseFile(completion.licenseId, checkoutFetch)
        } catch {
            setLicenseDownloadError(true)
        } finally {
            setIsDownloadingLicense(false)
        }
    }

    return (
        <CheckoutSuccessStatusView
            celebrate={celebrate}
            checkoutRetryHref={checkoutReturnQuery === null ? `/${locale}/subscription` : `/${locale}/checkout${checkoutReturnQuery ? `?${checkoutReturnQuery}` : ""}`}
            completion={completion}
            content={content}
            errorMessage={errorMessage}
            isDownloadingLicense={isDownloadingLicense}
            isGuestCheckout={isGuestCheckout}
            licenseDownloadError={licenseDownloadError}
            locale={locale}
            onDownloadLicense={() => void downloadSelfHostedLicense()}
            onRetry={() => {
                pollingStartedAtRef.current = Date.now()
                pollAttemptRef.current = 0
                checkoutPendingChecksRef.current = 0
                setStatus("LOADING")
                setAttempt((current) => current + 1)
            }}
            planQuantities={planQuantities}
            pricingContent={pricingContent}
            sculptorUrl={sculptorUrl}
            status={status}
            subscriptionConfig={subscriptionConfig}
        />
    )
}

function CheckoutSuccessStatusView({
    celebrate,
    checkoutRetryHref,
    completion,
    content,
    errorMessage,
    isDownloadingLicense,
    isGuestCheckout,
    licenseDownloadError,
    locale,
    onDownloadLicense,
    onRetry,
    planQuantities,
    pricingContent,
    sculptorUrl,
    status,
    subscriptionConfig,
}: CheckoutSuccessStatusViewProps) {
    const reducedMotion = useReducedMotion()
    const stagger: Variants = { hidden: {}, show: {} }
    // The content arrives in three short steps after the icon: the heading with its text, then the order card, then
    // the hint and the buttons. `custom` on each element names its step.
    const reveal: Variants = {
        hidden: { opacity: 0, y: reducedMotion ? 0 : 12, filter: reducedMotion ? "none" : "blur(4px)" },
        show: (step: RevealStep = 1) => ({
            opacity: 1,
            y: 0,
            filter: "none",
            transition: { delay: reducedMotion ? 0 : REVEAL_STEP_DELAY[step], duration: reducedMotion ? 0.15 : 0.45, ease: [0.22, 1, 0.36, 1] },
        }),
    }
    const fulfillmentConfirmed = status === "FULFILLMENT_PENDING" || status === "READY" || (status === "DELAYED" && completion?.state === "FULFILLMENT_PENDING")
    const statusFailed = status === "FAILED" || status === "INVALID"
    // Until Crater confirms the session was completed, the user may still have cancelled the payment,
    // so "license being prepared" would be premature. Show a neutral spinner instead.
    const paymentSubmitted = status === "PAYMENT_PENDING" || status === "FULFILLMENT_PENDING"
    const heading =
        status === "DELAYED" ? content.delayedHeading : status === "FAILED" ? content.failedHeading : status === "INVALID" ? content.invalidHeading : fulfillmentConfirmed ? content.heading : null
    const description =
        status === "DELAYED"
            ? fulfillmentConfirmed
                ? content.delayedConfirmedDescription
                : content.delayedPendingDescription
            : status === "FAILED"
              ? content.failedDescription
              : status === "INVALID"
                ? content.invalidDescription
                : fulfillmentConfirmed
                  ? content.description
                  : null
    const licenseAccessUrl =
        status === "READY" && completion?.licenseId ? `/api/crater/licenses/access?${new URLSearchParams({ locale, customerId: completion.customerId, licenseId: completion.licenseId })}` : null
    const confirmedConfiguration = fulfillmentConfirmed ? completion?.configuration : null
    const confirmedPricing = fulfillmentConfirmed ? completion?.pricing : null
    const planKey = confirmedConfiguration?.plan
    const plan: SubscriptionPlan = planKey === "pro" || planKey === "max" ? planKey : "custom"
    const includedQuantities = plan === "custom" ? null : planQuantities?.[plan]
    const currencyDivisor = confirmedPricing
        ? 10 ** (new Intl.NumberFormat(getIntlLocale(locale), { style: "currency", currency: confirmedPricing.currency.toUpperCase() }).resolvedOptions().maximumFractionDigits ?? 2)
        : 100

    return (
        <>
            {celebrate && !reducedMotion ? <CheckoutConfetti /> : null}
            <AnimatePresence mode="wait" initial={false}>
                <motion.div
                    key={fulfillmentConfirmed ? "confirmed" : status === "ERROR" ? "error" : statusFailed ? "failed" : "pending"}
                    variants={stagger}
                    initial="hidden"
                    animate="show"
                    exit={{ opacity: 0, transition: { duration: reducedMotion ? 0 : 0.2 } }}
                    className="flex flex-col items-center justify-center gap-2"
                >
                    {fulfillmentConfirmed || status === "ERROR" ? (
                        <div className="mb-2 size-12 shrink-0">
                            {status === "READY" || status === "ERROR" ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: reducedMotion ? 0.15 : 0.35, ease: [0.22, 1, 0.36, 1] }}
                                    className={`flex size-12 items-center justify-center rounded-2xl shadow-[inset_0_1px_1px_#bfbfbf1a] ${status === "READY" ? "bg-brand/10 text-brand" : "bg-error/10 text-error"}`}
                                >
                                    {status === "READY" ? <DrawnCheck reducedMotion={Boolean(reducedMotion)} /> : <IconX aria-hidden="true" size={28} />}
                                </motion.div>
                            ) : null}
                        </div>
                    ) : null}
                    {heading && (
                        <motion.h1 variants={reveal} custom={1} className="text-3xl font-extrabold text-white">
                            {heading}
                        </motion.h1>
                    )}
                    {description && (
                        <motion.div variants={reveal} custom={1} className="max-w-lg">
                            {status === "DELAYED" ? (
                                <Alert color="info">{description}</Alert>
                            ) : statusFailed ? (
                                <Alert color="error">{description}</Alert>
                            ) : (
                                <p className="text-secondary">{description}</p>
                            )}
                        </motion.div>
                    )}
                    {fulfillmentConfirmed && isGuestCheckout && (
                        <motion.div variants={reveal} custom={2} className="my-2 max-w-lg">
                            <Alert color="info">{content.guestAccountHint}</Alert>
                        </motion.div>
                    )}
                    {confirmedConfiguration && confirmedPricing ? (
                        <motion.div variants={reveal} custom={2} className="my-2 w-full text-left">
                            <CheckoutPricingOverview
                                confirmedPricing={{
                                    aiTokens: confirmedConfiguration.aiTokens ?? includedQuantities?.aiTokens ?? null,
                                    currency: confirmedPricing.currency,
                                    customerType:
                                        confirmedConfiguration.customerType === "business" ? "b2b" : confirmedConfiguration.customerType === "personal" ? "b2c" : confirmedConfiguration.customerType,
                                    deployment: confirmedConfiguration.deploymentType,
                                    discountAmount: confirmedPricing.discount / currencyDivisor,
                                    paymentPeriod: confirmedConfiguration.paymentPeriod,
                                    plan,
                                    subtotalPrice: confirmedPricing.subtotal / currencyDivisor,
                                    taxAmount: confirmedPricing.tax / currencyDivisor,
                                    totalPrice: confirmedPricing.total / currencyDivisor,
                                    workflowExecutions: confirmedConfiguration.workflowExecutions ?? includedQuantities?.workflowExecutions ?? null,
                                }}
                                content={pricingContent}
                                locale={locale}
                                subscriptionConfig={subscriptionConfig}
                            />
                        </motion.div>
                    ) : null}
                    {status === "READY" && completion?.receipt ? (
                        <motion.div variants={reveal} custom={2} className="mb-2 w-full text-left">
                            <CheckoutReceiptDetails content={content} locale={locale} receipt={completion.receipt} />
                        </motion.div>
                    ) : null}
                    {fulfillmentConfirmed && (
                        <motion.p variants={reveal} custom={3} className="text-sm text-tertiary mb-4">
                            {content.receiptHint}
                        </motion.p>
                    )}
                    {status === "ERROR" && (
                        <motion.div variants={reveal} custom={3}>
                            <Alert color="error">{errorMessage}</Alert>
                        </motion.div>
                    )}
                    <motion.div variants={reveal} custom={3}>
                        <AnimatePresence mode="wait" initial={false}>
                            {status === "READY" && licenseAccessUrl ? (
                                <motion.div key="ready" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-2">
                                    <div className="flex flex-wrap items-center justify-center gap-2">
                                        {!isGuestCheckout && (
                                            <LinkButton
                                                href={licenseAccessUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                prefetch={false}
                                                showArrow={false}
                                                className={`${LINK_BUTTON_CLASS_NAME} button--normal`}
                                            >
                                                {content.licenseDashboardLabel}
                                            </LinkButton>
                                        )}
                                        {completion?.configuration?.deploymentType === "cloud" && sculptorUrl ? (
                                            <LinkButton
                                                href={sculptorUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                showArrow={false}
                                                className={`${LINK_BUTTON_CLASS_NAME} button--filled bg-white/80! hover:bg-white! text-primary!`}
                                            >
                                                <IconCloud aria-hidden="true" size={17} />
                                                <span className="ml-1">{content.sculptorLabel}</span>
                                            </LinkButton>
                                        ) : completion?.configuration?.deploymentType === "self_hosted" ? (
                                            <Button type="button" variant="filled" className="bg-white/80! hover:bg-white! text-primary!" disabled={isDownloadingLicense} onClick={onDownloadLicense}>
                                                {isDownloadingLicense ? <ButtonLoader label={content.licenseDownloadLabel} /> : <IconDownload aria-hidden="true" size={17} />}
                                                {!isDownloadingLicense ? content.licenseDownloadLabel : null}
                                            </Button>
                                        ) : null}
                                    </div>
                                    {licenseDownloadError ? <Alert color="error">{content.licenseDownloadError}</Alert> : null}
                                </motion.div>
                            ) : status === "ERROR" || status === "DELAYED" ? (
                                <motion.div key="retry" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                    <Button type="button" variant="normal" onClick={onRetry}>
                                        {content.licenseStatusRetryLabel}
                                    </Button>
                                </motion.div>
                            ) : statusFailed ? (
                                <motion.div key="failed" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                    <LinkButton href={checkoutRetryHref} showArrow={false} className="border-b-0">
                                        {content.checkoutRetryLabel}
                                    </LinkButton>
                                </motion.div>
                            ) : paymentSubmitted ? (
                                <motion.div key="pending" exit={{ opacity: 0, transition: { duration: reducedMotion ? 0 : 0.2 } }}>
                                    <Button type="button" variant="normal" disabled>
                                        <ButtonLoader label={content.licensePendingLabel} />
                                    </Button>
                                </motion.div>
                            ) : (
                                <motion.div key="checking" exit={{ opacity: 0, transition: { duration: reducedMotion ? 0 : 0.2 } }}>
                                    <Loader size={20} className="text-tertiary" />
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                    {fulfillmentConfirmed || status === "DELAYED" || status === "ERROR" ? (
                        <motion.div variants={reveal} custom={3} className="mt-4">
                            <CheckoutSupportLine content={content} />
                        </motion.div>
                    ) : null}
                </motion.div>
            </AnimatePresence>
        </>
    )
}
