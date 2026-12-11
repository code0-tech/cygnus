"use client"

import { CheckoutCaptcha } from "@/components/checkout/form/CheckoutCaptcha"
import { useCheckoutCaptcha } from "@/components/checkout/form/useCheckoutCaptcha"
import { ButtonLoader } from "@/components/ui/Loader"
import { createGuestCheckout } from "@/lib/checkout/client"
import { Alert, Button, EmailInput, emailValidation } from "@code0-tech/pictor"
import type { CaptchaProviderBasic } from "@code0-tech/sagittarius-graphql-types"
import { useRouter } from "next/navigation"
import { type SyntheticEvent, useState } from "react"

interface CheckoutGuestFormProps {
    /** Sagittarius' public captcha configuration; null when guest creation needs no captcha. */
    captchaProvider: CaptchaProviderBasic | null
    /** CSP nonce of the checkout section, for the captcha provider's script. */
    nonce?: string
    emailLabel: string
    emailPlaceholder: string
    errorMessage: string
    guestCreationErrorMessage: string
    guestHref: string
    invalidEmailMessage: string
    rateLimitErrorMessage: string
    submitLabel: string
}

export function CheckoutGuestForm({ captchaProvider: configuredCaptchaProvider, nonce, emailLabel, emailPlaceholder, errorMessage, guestCreationErrorMessage, guestHref, invalidEmailMessage, rateLimitErrorMessage, submitLabel }: CheckoutGuestFormProps) {
    const router = useRouter()
    const [email, setEmail] = useState("")
    const [error, setError] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const normalizedEmail = email.trim()
    const validEmail = emailValidation(normalizedEmail)
    const { captchaProvider, captchaResetKey, captcha, captchaPending, setCaptchaToken, resetCaptcha } = useCheckoutCaptcha(configuredCaptchaProvider)

    const prefetchCheckout = () => {
        router.prefetch(guestHref)
    }

    const submit = async (event: SyntheticEvent<HTMLFormElement, SubmitEvent>) => {
        event.preventDefault()
        if (!validEmail || isSubmitting || captchaPending) return

        setIsSubmitting(true)
        setError(null)

        try {
            const checkoutId = await createGuestCheckout(normalizedEmail, captcha)
            const target = new URL(guestHref, window.location.origin)
            target.searchParams.set("guestCheckout", checkoutId)
            router.push(`${target.pathname}${target.search}`)
        } catch (error) {
            const failure = error && typeof error === "object" ? (error as { errorCode?: unknown; status?: unknown }) : null
            if (failure?.errorCode === "INVALID_EMAIL") {
                setError(invalidEmailMessage)
            } else if (failure?.errorCode === "GUEST_USER_CREATION_FAILED") {
                setError(guestCreationErrorMessage)
            } else if (failure?.status === 429) {
                setError(rateLimitErrorMessage)
            } else {
                setError(errorMessage)
            }
            setIsSubmitting(false)
        } finally {
            // Sagittarius accepts a captcha token only once, so every request needs a fresh one.
            resetCaptcha()
        }
    }

    return (
        <form onSubmit={(event) => void submit(event)} className="w-full space-y-3 text-left">
            <EmailInput
                title={emailLabel}
                name="guest-email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder={emailPlaceholder}
                value={email}
                onChange={(event) => setEmail(event.currentTarget.value)}
                onFocus={prefetchCheckout}
                className="w-full!"
            />
            <CheckoutCaptcha provider={captchaProvider} resetKey={captchaResetKey} onTokenChange={setCaptchaToken} nonce={nonce} />
            <Button type="submit" variant="normal" disabled={!validEmail || isSubmitting || captchaPending} className="h-11! w-full! font-normal! text-base!">
                {isSubmitting ? <ButtonLoader label={submitLabel} /> : submitLabel}
            </Button>
            {error && (
                <Alert color="error">
                    {error}
                </Alert>
            )}
        </form>
    )
}
