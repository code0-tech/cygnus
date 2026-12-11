import "server-only"

import type { CaptchaProviderBasic } from "@code0-tech/sagittarius-graphql-types"

const SAGITTARIUS_REQUEST_TIMEOUT_MS = 5_000

const APPLICATION_CAPTCHA_PROVIDER_QUERY = `
    query ApplicationCaptchaProvider {
        application {
            captchaProvider {
                __typename
                enabled
                cloudflareTurnstile {
                    __typename
                    sitekey
                }
            }
        }
    }
`

interface ApplicationCaptchaProviderData {
    application?: { captchaProvider?: CaptchaProviderBasic | null } | null
}

/**
 * Reads the public captcha configuration from Sagittarius. This is the only direct Sagittarius request Cygnus makes
 * (see docs/crater.md): Crater forwards the captcha response of `usersCreateGuestUser` to Sagittarius but exposes no
 * provider configuration itself. `application.captchaProvider` is readable without a login and holds no secret.
 *
 * Returns null when no provider is enabled, SAGITTARIUS_GRAPHQL_URL is unset, or Sagittarius cannot be read, so the
 * guest form behaves exactly as without captcha. If Sagittarius does require one in that case, guest creation fails
 * with GUEST_USER_CREATION_FAILED, which the form already reports.
 */
export async function getCaptchaProvider(): Promise<CaptchaProviderBasic | null> {
    const uri = process.env.SAGITTARIUS_GRAPHQL_URL?.trim()
    if (!uri) return null

    try {
        const response = await fetch(uri, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ operationName: "ApplicationCaptchaProvider", query: APPLICATION_CAPTCHA_PROVIDER_QUERY }),
            cache: "no-store",
            signal: AbortSignal.timeout(SAGITTARIUS_REQUEST_TIMEOUT_MS),
        })
        if (!response.ok) throw new Error(`Sagittarius answered with HTTP ${response.status}.`)

        const body = (await response.json()) as { data?: ApplicationCaptchaProviderData | null; errors?: unknown[] }
        if (body.errors?.length) throw new Error("Sagittarius returned GraphQL errors.")

        const provider = body.data?.application?.captchaProvider
        return provider?.enabled ? provider : null
    } catch (error) {
        console.error("Sagittarius captcha provider error:", error instanceof Error ? error.message : "UnknownError")
        return null
    }
}
