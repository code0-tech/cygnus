import { CheckoutErrorState } from "@/components/checkout/form/CheckoutErrorState"
import { CheckoutGuestForm } from "@/components/checkout/form/CheckoutGuestForm"
import { CheckoutLoginSessionGate } from "@/components/checkout/login/CheckoutLoginSessionGate"
import { CheckoutLegalFooter } from "@/components/checkout/shared/CheckoutLegalFooter"
import { HapticButtonLink } from "@/components/ui/HapticButtonLink"
import { getFooter, getGlobal } from "@/lib/cms"
import {
    CHECKOUT_LOGIN_NOTICE_PARAM,
    createCheckoutLoginStartPath,
    createCheckoutQuery,
    resolveCheckoutLoginNotice,
    resolveCheckoutSessionHref,
    type CheckoutSearchParams,
} from "@/lib/checkout/checkoutLogin"
import { assertCheckoutParameters } from "@/lib/checkout/checkoutParameters"
import { CRATER_USER_LOGIN_COOKIE_NAME, CRATER_USER_LOGIN_COOKIE_VALUE } from "@/lib/crater/sessionCookies"
import { isSupportedLocale } from "@/lib/i18n"
import { getCaptchaProvider } from "@/lib/sagittarius/captchaProvider.server"
import { resolveSiteUrl } from "@/lib/siteConfig"
import type { Metadata } from "next"
import { cookies, headers } from "next/headers"
import { notFound, redirect } from "next/navigation"
import Image from "next/image"
import Link from "next/link"

export const metadata: Metadata = { title: "Login" }

interface CheckoutLoginPageProps {
    params: Promise<{ locale: string }>
    searchParams: Promise<CheckoutSearchParams>
}

export default async function CheckoutLoginPage({ params, searchParams }: CheckoutLoginPageProps) {
    const [{ locale }, resolvedSearchParams] = await Promise.all([params, searchParams])
    if (!isSupportedLocale(locale)) notFound()

    const query = createCheckoutQuery(resolvedSearchParams)
    const checkoutParameters = new URLSearchParams(query)
    try {
        assertCheckoutParameters(checkoutParameters)
    } catch {
        redirect(`/${locale}/subscription?${checkoutParameters.toString()}`)
    }

    const [content, errors, footer, captchaProvider, requestHeaders] = await Promise.all([
        getGlobal("checkout", locale),
        getGlobal("errors", locale),
        getFooter(locale),
        getCaptchaProvider(),
        headers(),
    ])
    if (!content?.login || !content.form || !errors) notFound()

    const guestHref = `/${locale}/checkout${query ? `?${query}` : ""}`
    const siteUrl = resolveSiteUrl()
    const configurationUrlParam = resolvedSearchParams.configurationUrl
    const configurationUrlValue = Array.isArray(configurationUrlParam) ? configurationUrlParam[0] : configurationUrlParam
    const fallbackConfigurationUrl = new URL(`/${locale}/subscription`, siteUrl)
    let cancelUrl = fallbackConfigurationUrl.toString()

    if (configurationUrlValue) {
        try {
            const requestedConfigurationUrl = new URL(configurationUrlValue, siteUrl)
            if (requestedConfigurationUrl.origin === siteUrl.origin) cancelUrl = requestedConfigurationUrl.toString()
        } catch {
            // Keep the localized subscription page as the safe cancellation target.
        }
    }

    const loginHref = createCheckoutLoginStartPath(guestHref, cancelUrl)
    const notice = resolveCheckoutLoginNotice(resolvedSearchParams[CHECKOUT_LOGIN_NOTICE_PARAM])
    // A notice means the checkout just signed the visitor out because that session cannot continue. Resuming a
    // session that survived the sign-out would only return to the same failing checkout, so the choice stays open.
    const hasAccountLogin = !notice && (await cookies()).get(CRATER_USER_LOGIN_COOKIE_NAME)?.value === CRATER_USER_LOGIN_COOKIE_VALUE
    const sessionHref = resolveCheckoutSessionHref(new URLSearchParams(query), guestHref, loginHref)

    return (
        <div className="flex min-h-full flex-col">
            <CheckoutLoginSessionGate sessionHref={sessionHref} checkSession={hasAccountLogin}>
                <main className="flex flex-1 items-center justify-center py-8">
                    <div className="flex w-full max-w-3xl flex-col gap-8 text-center">
                        <Link href="/" className="mx-auto flex w-fit">
                            <Image src="/code0_text_logo_white.png" alt="code0" width={128} height={32} className="h-8 w-32 object-contain" priority />
                        </Link>

                        {notice === "customerTypeMismatch" && (
                            <div className="mx-auto w-full max-w-xl text-left">
                                <CheckoutErrorState message={errors.checkoutCustomerTypeLogin} />
                            </div>
                        )}

                        <div className="relative mt-10 grid gap-8 md:grid-cols-2 md:gap-0">
                            <section className="flex flex-col items-center md:px-10">
                                <h1 className="text-balance text-2xl font-extrabold text-white sm:text-3xl">{content.login.heading}</h1>
                                <p className="mt-3 max-w-sm flex-1 text-sm leading-6 text-secondary">{content.login.description}</p>
                                <div className="mt-7 w-full">
                                    <HapticButtonLink href={loginHref} reloadDocument variant="filled" className="h-11! w-full! bg-white/90! font-semibold! text-primary! hover:bg-white!">
                                        {content.login.loginLabel}
                                    </HapticButtonLink>
                                </div>
                            </section>

                            <div aria-hidden="true" className="h-px bg-white/10 md:absolute md:inset-y-0 md:left-1/2 md:h-auto md:w-px" />

                            <section className="flex flex-col items-center md:px-10">
                                <h2 className="text-balance text-2xl font-extrabold text-white sm:text-3xl">{content.login.guestHeading}</h2>
                                <p className="mt-3 max-w-sm flex-1 text-sm leading-6 text-secondary">{content.login.guestDescription}</p>
                                <div className="mt-7 w-full">
                                    <CheckoutGuestForm
                                        captchaProvider={captchaProvider}
                                        nonce={requestHeaders.get("x-nonce") ?? undefined}
                                        emailLabel={content.form.emailLabel}
                                        emailPlaceholder={content.form.emailPlaceholder}
                                        errorMessage={errors.sessionUnavailable}
                                        guestCreationErrorMessage={content.login.guestCreationErrorMessage}
                                        guestHref={guestHref}
                                        invalidEmailMessage={content.login.invalidEmailMessage}
                                        rateLimitErrorMessage={content.login.rateLimitErrorMessage}
                                        submitLabel={content.login.guestLabel}
                                    />
                                </div>
                            </section>
                        </div>
                    </div>
                </main>
            </CheckoutLoginSessionGate>
            <CheckoutLegalFooter className="shrink-0 justify-center pt-8" currentYear={new Date().getUTCFullYear()} footer={footer} locale={locale} />
        </div>
    )
}
