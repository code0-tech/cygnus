/*
 * The checkout configuration to return to when a payment fails or is abandoned. Stripe's return URL carries only the
 * session ID, so the success page cannot be mistaken for a receipt built from URL parameters; the order it shows comes
 * from Crater. Crater has no configuration for a session that did not complete, so the checkout remembers it here
 * right before confirming. Like the contact draft, a guest's selection stays in sessionStorage and is never persisted
 * browser-wide.
 */

const CHECKOUT_RETURN_KEY = "code0.checkout.return"
// A Stripe Checkout Session expires after at most 24 hours.
const CHECKOUT_RETURN_TTL_MS = 24 * 60 * 60 * 1000
// One-shot or session state that must not be carried back into the checkout.
const CHECKOUT_RETURN_TRANSIENT_PARAMS = ["authError", "loginNotice", "paymentFailed", "session_id", "token"]

interface CheckoutReturnEntry {
    sessionId: string
    query: string
    expiresAt: number
}

function returnStorage(isGuestCheckout: boolean) {
    return isGuestCheckout ? window.sessionStorage : window.localStorage
}

export function saveCheckoutReturnQuery(sessionId: string, searchParams: URLSearchParams) {
    const query = new URLSearchParams(searchParams)
    CHECKOUT_RETURN_TRANSIENT_PARAMS.forEach((key) => query.delete(key))
    const entry: CheckoutReturnEntry = { sessionId, query: query.toString(), expiresAt: Date.now() + CHECKOUT_RETURN_TTL_MS }
    try {
        returnStorage(query.has("guestCheckout")).setItem(CHECKOUT_RETURN_KEY, JSON.stringify(entry))
    } catch {
        // Without storage a failed payment returns to the plan selection instead of the configured checkout.
    }
}

/** The checkout query saved for exactly this Stripe session, or `null` when there is none (other tab, expired, cleared). */
export function readCheckoutReturnQuery(sessionId: string, isGuestCheckout: boolean): string | null {
    try {
        const stored = returnStorage(isGuestCheckout).getItem(CHECKOUT_RETURN_KEY)
        if (!stored) return null
        const entry = JSON.parse(stored) as Partial<CheckoutReturnEntry>
        if (entry.sessionId !== sessionId || typeof entry.query !== "string" || typeof entry.expiresAt !== "number" || entry.expiresAt < Date.now()) return null
        return entry.query
    } catch {
        return null
    }
}

export function clearCheckoutReturnQuery(isGuestCheckout: boolean) {
    try {
        returnStorage(isGuestCheckout).removeItem(CHECKOUT_RETURN_KEY)
    } catch {
        // Nothing to clear without storage.
    }
}
