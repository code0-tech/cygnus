// The confetti celebrates a purchase once. Reloading the success page, or opening it again later, shows the confirmed
// order without replaying it. Only the last celebrated session is kept, so nothing accumulates in storage.
const CHECKOUT_CELEBRATED_KEY = "code0.checkout.celebrated"

/** Marks the session as celebrated and tells whether this is the first time, i.e. whether to play the confetti. */
export function claimCheckoutCelebration(sessionId: string) {
    try {
        if (window.localStorage.getItem(CHECKOUT_CELEBRATED_KEY) === sessionId) return false
        window.localStorage.setItem(CHECKOUT_CELEBRATED_KEY, sessionId)
        return true
    } catch {
        // Without storage the confetti cannot be remembered; skipping it is the quieter failure.
        return false
    }
}
