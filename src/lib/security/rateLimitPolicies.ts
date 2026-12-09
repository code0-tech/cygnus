export type RateLimitPolicyName =
    | "login"
    | "guest"
    | "checkout"
    | "checkoutStatus"
    | "customer"
    | "paymentMethodSetup"
    | "subscription"
    | "subscriptionPreview"
    | "invoicePreview"
    | "invoicePayment"
    | "offer"
    | "dashboard"
    | "contact"
    | "jobApplication"

interface RateLimitPolicyDefinition {
    maxEnvKey: string
    defaultMax: number
    windowEnvKey: string
    defaultWindowSeconds: number
}

export interface RateLimitPolicy {
    max: number
    windowSeconds: number
}

const policyDefinitions = {
    login: {
        maxEnvKey: "CRATER_LOGIN_RATE_LIMIT_MAX",
        defaultMax: 50,
        windowEnvKey: "CRATER_LOGIN_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 2 * 60,
    },
    // Its own budget rather than the login one: guest creation depends on Sagittarius, and a Sagittarius
    // that refuses every guest must not also lock the browser out of the plain session route the checkout
    // needs afterwards.
    guest: {
        maxEnvKey: "CRATER_GUEST_RATE_LIMIT_MAX",
        defaultMax: 20,
        windowEnvKey: "CRATER_GUEST_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 5 * 60,
    },
    checkout: {
        maxEnvKey: "CRATER_CHECKOUT_RATE_LIMIT_MAX",
        defaultMax: 50,
        windowEnvKey: "CRATER_CHECKOUT_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 5 * 60,
    },
    // Polling starts at 2 seconds and backs off to 10 seconds over five minutes.
    checkoutStatus: {
        maxEnvKey: "CRATER_CHECKOUT_STATUS_RATE_LIMIT_MAX",
        defaultMax: 200,
        windowEnvKey: "CRATER_CHECKOUT_STATUS_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 60,
    },
    customer: {
        maxEnvKey: "CRATER_CUSTOMER_RATE_LIMIT_MAX",
        defaultMax: 20,
        windowEnvKey: "CRATER_CUSTOMER_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 5 * 60,
    },
    paymentMethodSetup: {
        maxEnvKey: "CRATER_PAYMENT_METHOD_SETUP_RATE_LIMIT_MAX",
        defaultMax: 20,
        windowEnvKey: "CRATER_PAYMENT_METHOD_SETUP_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 5 * 60,
    },
    subscription: {
        maxEnvKey: "CRATER_SUBSCRIPTION_RATE_LIMIT_MAX",
        defaultMax: 50,
        windowEnvKey: "CRATER_SUBSCRIPTION_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 5 * 60,
    },
    subscriptionPreview: {
        maxEnvKey: "CRATER_SUBSCRIPTION_PREVIEW_RATE_LIMIT_MAX",
        defaultMax: 120,
        windowEnvKey: "CRATER_SUBSCRIPTION_PREVIEW_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 5 * 60,
    },
    invoicePreview: {
        maxEnvKey: "CRATER_INVOICE_PREVIEW_RATE_LIMIT_MAX",
        defaultMax: 60,
        windowEnvKey: "CRATER_INVOICE_PREVIEW_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 5 * 60,
    },
    invoicePayment: {
        maxEnvKey: "CRATER_INVOICE_PAYMENT_RATE_LIMIT_MAX",
        defaultMax: 20,
        windowEnvKey: "CRATER_INVOICE_PAYMENT_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 5 * 60,
    },
    offer: {
        maxEnvKey: "CRATER_OFFER_RATE_LIMIT_MAX",
        defaultMax: 20,
        windowEnvKey: "CRATER_OFFER_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 5 * 60,
    },
    // The reading license dashboard routes (dashboard data, customer, payment methods, license export and access links)
    // fan out to Crater, Sagittarius and Stripe; a license access lookup alone may page through hundreds of Crater
    // queries. They share one budget because a single page view already hits several of them.
    dashboard: {
        maxEnvKey: "CRATER_DASHBOARD_RATE_LIMIT_MAX",
        defaultMax: 120,
        windowEnvKey: "CRATER_DASHBOARD_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 5 * 60,
    },
    contact: {
        maxEnvKey: "CONTACT_RATE_LIMIT_MAX",
        defaultMax: 10,
        windowEnvKey: "CONTACT_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 10 * 60,
    },
    jobApplication: {
        maxEnvKey: "JOBS_RATE_LIMIT_MAX",
        defaultMax: 10,
        windowEnvKey: "JOBS_RATE_LIMIT_WINDOW_SECONDS",
        defaultWindowSeconds: 10 * 60,
    },
} satisfies Record<RateLimitPolicyName, RateLimitPolicyDefinition>

function positiveInteger(value: string | undefined, fallback: number) {
    if (!value || !/^\d+$/.test(value)) return fallback

    const parsed = Number.parseInt(value, 10)
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback
}

export function getRateLimitPolicy(name: RateLimitPolicyName, environment: Readonly<Record<string, string | undefined>> = process.env): RateLimitPolicy {
    const definition = policyDefinitions[name]
    return {
        max: positiveInteger(environment[definition.maxEnvKey], definition.defaultMax),
        windowSeconds: positiveInteger(environment[definition.windowEnvKey], definition.defaultWindowSeconds),
    }
}
