import { CheckoutStageProvider } from "@/components/checkout/state/CheckoutStageProvider"
import { StripeProvider } from "@/components/providers/StripeProvider"
import { getClientConfig } from "@/lib/clientConfig.server"
import { isSupportedLocale } from "@/lib/i18n"
import type { Metadata } from "next"
import type { ReactNode } from "react"
import { notFound } from "next/navigation"

export const metadata: Metadata = {
    robots: { index: false, follow: false },
}

// The strict CSP for this section relies on a per-request nonce, which Next.js can only apply when rendering dynamically.
export const dynamic = "force-dynamic"

interface CheckoutLayoutProps {
    children: ReactNode
    params: Promise<{ locale: string }>
}

// Only the shell lives here. Which chrome a route gets is decided by the route itself, never by reading the pathname in
// a client component: that value can already point at the next route while the current HTML is still hydrating.
export default async function CheckoutLayout({ children, params }: CheckoutLayoutProps) {
    const { locale } = await params
    if (!isSupportedLocale(locale)) notFound()

    const { stripePublicKey } = getClientConfig()

    return (
        <StripeProvider key={`${stripePublicKey}:${locale}`} locale={locale} publicKey={stripePublicKey}>
            <CheckoutStageProvider>
                <div data-checkout-shell="" className="flex min-h-dvh flex-col">
                    {children}
                </div>
            </CheckoutStageProvider>
        </StripeProvider>
    )
}
