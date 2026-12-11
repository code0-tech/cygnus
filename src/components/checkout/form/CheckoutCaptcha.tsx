"use client"

import type { CaptchaProviderBasic } from "@code0-tech/sagittarius-graphql-types"
import { Turnstile } from "@marsidev/react-turnstile"
import { useCallback } from "react"

interface CheckoutCaptchaProps {
    provider: CaptchaProviderBasic | null
    resetKey: number
    onTokenChange: (token: string | null) => void
    /** CSP nonce of the checkout section, applied to the provider's script tag. */
    nonce?: string
}

/** Renders the widget of the configured captcha provider. Further providers get their own branch here. */
export function CheckoutCaptcha({ provider, resetKey, onTokenChange, nonce }: CheckoutCaptchaProps) {
    const handleSuccess = useCallback((token: string) => onTokenChange(token), [onTokenChange])
    const handleReset = useCallback(() => onTokenChange(null), [onTokenChange])

    if (provider?.cloudflareTurnstile?.sitekey) {
        return (
            <Turnstile
                key={resetKey}
                siteKey={provider.cloudflareTurnstile.sitekey}
                options={{ theme: "dark", size: "flexible" }}
                scriptOptions={nonce ? { nonce } : undefined}
                onSuccess={handleSuccess}
                onExpire={handleReset}
                onError={handleReset}
            />
        )
    }

    return null
}
