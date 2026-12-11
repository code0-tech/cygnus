import { parseCraterPaymentPeriod, parseCraterPlan } from "@/lib/crater/values"
import type { CaptchaInput, CheckoutPaymentPeriod, CheckoutPlan, Scalars } from "@code0-tech/crater-graphql-types"

export type JsonObject = Record<string, unknown>

export async function readJsonObject(request: Request): Promise<JsonObject | null> {
    try {
        const body: unknown = await request.json()
        return body !== null && typeof body === "object" && !Array.isArray(body) ? (body as JsonObject) : null
    } catch {
        return null
    }
}

export function optionalString(value: unknown) {
    return typeof value === "string" && value.trim() ? value.trim() : undefined
}

const EMAIL_MAX_LENGTH = 254
const EMAIL_LOCAL_PART_MAX_LENGTH = 64
const EMAIL_PATTERN = /^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+\.[^\s@\p{Cc}]+$/u

export function isValidEmail(value: string) {
    return value.length <= EMAIL_MAX_LENGTH && value.indexOf("@") <= EMAIL_LOCAL_PART_MAX_LENGTH && EMAIL_PATTERN.test(value)
}

// Cloudflare documents Turnstile responses as at most 2048 characters.
const CAPTCHA_RESPONSE_MAX_LENGTH = 2048

/**
 * Reads an optional captcha response for Crater's `CaptchaInput`. Anything that is not a usable response is dropped
 * rather than rejected: whether a captcha is required is decided by Sagittarius, which then refuses the guest creation.
 */
export function readCaptchaInput(value: unknown): CaptchaInput | undefined {
    if (!value || typeof value !== "object" || Array.isArray(value)) return undefined

    const cloudflareTurnstileResponse = optionalString((value as JsonObject).cloudflareTurnstileResponse)
    if (!cloudflareTurnstileResponse || cloudflareTurnstileResponse.length > CAPTCHA_RESPONSE_MAX_LENGTH) return undefined

    return { cloudflareTurnstileResponse }
}

export function parseCheckoutQuantity(value: unknown): number | undefined {
    if (value == null || value === "") return undefined
    if ((typeof value !== "string" && typeof value !== "number") || !/^\d+$/.test(String(value))) return NaN
    const quantity = Number(value)
    return Number.isInteger(quantity) && quantity > 0 && quantity <= 2_147_483_647 ? quantity : NaN
}

export function readOptionalAddress(value: unknown) {
    if (value === undefined || value === null) {
        return undefined
    }

    if (typeof value !== "object" || Array.isArray(value)) {
        return null
    }

    const address = value as JsonObject

    return {
        ...(optionalString(address.city) ? { city: optionalString(address.city) } : {}),
        ...(optionalString(address.country) ? { country: optionalString(address.country) } : {}),
        ...(optionalString(address.line1) ? { line1: optionalString(address.line1) } : {}),
        ...(optionalString(address.line2) ? { line2: optionalString(address.line2) } : {}),
        ...(optionalString(address.postalCode) ? { postalCode: optionalString(address.postalCode) } : {}),
        ...(optionalString(address.state) ? { state: optionalString(address.state) } : {}),
    }
}

export function isCustomerId(value: string): value is Scalars["CustomerID"]["input"] {
    return /^gid:\/\/crater\/Customer\/\d+$/.test(value)
}

export function isLicenseId(value: string): value is Scalars["LicenseID"]["input"] {
    return /^gid:\/\/crater\/License\/\d+$/.test(value)
}

export function isInvoiceId(value: string): value is Scalars["InvoiceID"]["input"] {
    return /^gid:\/\/crater\/Invoice\/\d+$/.test(value)
}

export function isSubscriptionId(value: string): value is Scalars["SubscriptionID"]["input"] {
    return /^gid:\/\/crater\/Subscription\/\d+$/.test(value)
}

export type SubscriptionChangeFields = {
    plan?: CheckoutPlan
    paymentPeriod?: CheckoutPaymentPeriod
    aiTokens?: number
    workflowExecutions?: number
}

export function parseSubscriptionChangeFields(body: JsonObject | null, allowPaymentMethod = false): { error: string } | (SubscriptionChangeFields & { paymentMethodId?: string }) {
    const paymentMethodId = allowPaymentMethod ? optionalString(body?.paymentMethodId) : undefined
    if (allowPaymentMethod && body?.paymentMethodId !== undefined && !paymentMethodId) return { error: "A non-empty payment method id is required." }

    const planParam = optionalString(body?.plan)
    const plan = planParam ? parseCraterPlan(planParam) : undefined
    if (planParam && !plan) return { error: "plan must be pro, max, or custom." }

    const paymentPeriodParam = optionalString(body?.paymentPeriod)
    const paymentPeriod = paymentPeriodParam ? (parseCraterPaymentPeriod(paymentPeriodParam) ?? undefined) : undefined
    if (paymentPeriodParam && !paymentPeriod) return { error: "paymentPeriod must be monthly, quarterly, or yearly." }

    const aiTokens = parseCheckoutQuantity(body?.aiTokens)
    const workflowExecutions = parseCheckoutQuantity(body?.workflowExecutions)
    if (Number.isNaN(aiTokens) || Number.isNaN(workflowExecutions)) return { error: "aiTokens and workflowExecutions must be positive integers when provided." }
    if (!plan && !paymentPeriod && !aiTokens && !workflowExecutions && !paymentMethodId)
        return {
            error: allowPaymentMethod
                ? "At least one of plan, paymentPeriod, aiTokens, workflowExecutions, or paymentMethodId is required."
                : "At least one of plan, paymentPeriod, aiTokens, or workflowExecutions is required.",
        }

    return {
        ...(paymentMethodId ? { paymentMethodId } : {}),
        ...(plan ? { plan } : {}),
        ...(paymentPeriod ? { paymentPeriod } : {}),
        ...(aiTokens ? { aiTokens } : {}),
        ...(workflowExecutions ? { workflowExecutions } : {}),
    }
}
