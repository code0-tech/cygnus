import assert from "node:assert/strict"
import test, { afterEach, mock } from "node:test"
import React from "react"
import type { CaptchaInput } from "@code0-tech/crater-graphql-types"
import type { CaptchaProviderBasic } from "@code0-tech/sagittarius-graphql-types"
import { installDomTestEnvironment } from "../helpers/domTestEnvironment"

installDomTestEnvironment("https://example.com/en/checkout/login?plan=pro")

const guestRequests: { email: string; captcha: CaptchaInput | null | undefined }[] = []
let guestResult: () => Promise<string> = async () => "checkout-id"
const turnstileMounts: { siteKey: string; nonce?: string }[] = []

mock.module("next/navigation", {
    namedExports: { useRouter: () => ({ prefetch: () => {}, push: () => {} }) },
})
mock.module("@/lib/checkout/client", {
    namedExports: {
        createGuestCheckout: (email: string, captcha?: CaptchaInput | null) => {
            guestRequests.push({ email, captcha })
            return guestResult()
        },
    },
})
mock.module("@code0-tech/pictor", {
    namedExports: {
        Alert: ({ children }: { children: React.ReactNode }) => <div role="alert">{children}</div>,
        Button: ({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...props}>{children}</button>,
        EmailInput: ({ title, ...props }: React.InputHTMLAttributes<HTMLInputElement>) => <input aria-label={title} {...props} />,
        emailValidation: (value: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value),
    },
})
// Stands in for the Cloudflare widget: every mount is recorded, and "Solve captcha" reports a token.
mock.module("@marsidev/react-turnstile", {
    namedExports: {
        Turnstile: ({ siteKey, scriptOptions, onSuccess }: { siteKey: string; scriptOptions?: { nonce?: string }; onSuccess: (token: string) => void }) => {
            React.useEffect(() => {
                turnstileMounts.push({ siteKey, nonce: scriptOptions?.nonce })
            }, [siteKey, scriptOptions?.nonce])
            return (
                <button type="button" onClick={() => onSuccess(`token-${turnstileMounts.length}`)}>
                    Solve captcha
                </button>
            )
        },
    },
})

const { cleanup, fireEvent, render, screen, waitFor } = await import("@testing-library/react")
const { CheckoutGuestForm } = await import("../../src/components/checkout/form/CheckoutGuestForm")

afterEach(() => {
    cleanup()
    guestRequests.length = 0
    turnstileMounts.length = 0
    guestResult = async () => "checkout-id"
})

const turnstile: CaptchaProviderBasic = { enabled: true, cloudflareTurnstile: { sitekey: "1x00000000000000000000AA" } }

function renderForm(captchaProvider: CaptchaProviderBasic | null) {
    render(
        <CheckoutGuestForm
            captchaProvider={captchaProvider}
            nonce="test-nonce"
            emailLabel="Email"
            emailPlaceholder="you@example.com"
            errorMessage="Something went wrong"
            guestCreationErrorMessage="Guest creation failed"
            guestHref="/en/checkout?plan=pro"
            invalidEmailMessage="Invalid email"
            rateLimitErrorMessage="Too many requests"
            submitLabel="Continue as guest"
        />
    )
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "guest@example.com" } })
    return screen.getByRole("button", { name: "Continue as guest" }) as HTMLButtonElement
}

test("without an enabled provider the guest form shows no widget and sends no captcha", async () => {
    for (const provider of [null, { ...turnstile, enabled: false }]) {
        const submit = renderForm(provider)

        assert.equal(screen.queryByText("Solve captcha"), null)
        assert.equal(submit.disabled, false)
        fireEvent.click(submit)
        await waitFor(() => assert.equal(guestRequests.length, 1))
        assert.deepEqual(guestRequests[0], { email: "guest@example.com", captcha: null })

        cleanup()
        guestRequests.length = 0
    }
})

test("an enabled Turnstile blocks the guest form until it is solved and sends its response", async () => {
    const submit = renderForm(turnstile)

    assert.deepEqual(turnstileMounts, [{ siteKey: "1x00000000000000000000AA", nonce: "test-nonce" }])
    assert.equal(submit.disabled, true)
    fireEvent.submit(submit.closest("form")!)
    assert.equal(guestRequests.length, 0)

    fireEvent.click(screen.getByText("Solve captcha"))
    await waitFor(() => assert.equal(submit.disabled, false))
    fireEvent.click(submit)

    await waitFor(() => assert.equal(guestRequests.length, 1))
    assert.deepEqual(guestRequests[0].captcha, { cloudflareTurnstileResponse: "token-1" })
})

test("a failed guest request remounts the widget, since its token cannot be used twice", async () => {
    guestResult = async () => {
        throw Object.assign(new Error("refused"), { errorCode: "GUEST_USER_CREATION_FAILED" })
    }
    const submit = renderForm(turnstile)

    fireEvent.click(screen.getByText("Solve captcha"))
    await waitFor(() => assert.equal(submit.disabled, false))
    fireEvent.click(submit)

    await screen.findByText("Guest creation failed")
    // The remount is recorded in a passive effect, which may run after the error is already in the DOM.
    await waitFor(() => {
        assert.equal(turnstileMounts.length, 2)
        assert.equal(submit.disabled, true)
    })
    assert.deepEqual(guestRequests.map(({ captcha }) => captcha), [{ cloudflareTurnstileResponse: "token-1" }])
})
