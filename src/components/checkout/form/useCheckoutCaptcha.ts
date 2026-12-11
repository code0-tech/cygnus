"use client"

import type { CaptchaInput } from "@code0-tech/crater-graphql-types"
import type { CaptchaProviderBasic } from "@code0-tech/sagittarius-graphql-types"
import { useCallback, useMemo, useState } from "react"

/**
 * Holds the captcha token for one form. `captcha` is built per provider so further providers only add a branch here
 * and in CheckoutCaptcha. A token is valid for a single request, so callers reset after every request; the reset
 * remounts the widget through `captchaResetKey`, which works for any provider.
 */
export function useCheckoutCaptcha(provider: CaptchaProviderBasic | null | undefined) {
    const [captchaToken, setCaptchaToken] = useState<string | null>(null)
    const [captchaResetKey, setCaptchaResetKey] = useState(0)

    const captchaProvider = useMemo<CaptchaProviderBasic | null>(() => (provider?.enabled ? provider : null), [provider])

    const captcha = useMemo<CaptchaInput | null>(() => {
        if (!captchaToken) return null
        if (captchaProvider?.cloudflareTurnstile) return { cloudflareTurnstileResponse: captchaToken }
        return null
    }, [captchaProvider, captchaToken])

    const captchaPending = !!captchaProvider && !captcha

    const resetCaptcha = useCallback(() => {
        setCaptchaToken(null)
        setCaptchaResetKey((key) => key + 1)
    }, [])

    return { captchaProvider, captchaResetKey, captcha, captchaPending, setCaptchaToken, resetCaptcha }
}
