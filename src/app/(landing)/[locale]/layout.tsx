import ConsentManager from "@/components/providers/ConsentManager"
import { MotionProvider } from "@/components/providers/MotionProvider"
import { StripeProvider } from "@/components/providers/StripeProvider"
import { getClientConfig } from "@/lib/clientConfig.server"
import { DEFAULT_LOCALE, isSupportedLocale } from "@/lib/i18n"
import { createMetadata } from "@/lib/siteConfig"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import type { ReactNode } from "react"
import "../globals.css"

const inter = Inter({ style: "normal", weight: ["400", "600", "800"], subsets: ["latin"] })

export const metadata: Metadata = createMetadata()

interface LocaleLayoutProps {
    children: ReactNode
    params: Promise<{ locale: string }>
}

// Public pages are rendered on first request and then served from the ISR cache. Nothing is prerendered at build time
// because builds may run without a database, which would bake CMS fallbacks into the cached pages.
export const revalidate = 300

export function generateStaticParams() {
    return []
}

// Root layout of the landing site: `<html lang>` comes from the route instead of a request header, so pages stay static.
// Routes that need per-request rendering (checkout, licenses) opt in within their own layouts.
export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
    const { locale: requestedLocale } = await params
    const locale = isSupportedLocale(requestedLocale) ? requestedLocale : DEFAULT_LOCALE
    const { stripePublicKey } = getClientConfig()

    return (
        <html lang={locale} data-scroll-behavior="smooth">
            <body className={`${inter.className} tracking-[-0.5px] leading-normal bg-primary`}>
                <MotionProvider>
                    <div className={"bg-primary"}>
                        <ConsentManager locale={locale}>
                            <StripeProvider key={`${stripePublicKey}:${locale}`} locale={locale} publicKey={stripePublicKey}>
                                <div className="relative bg-primary overflow-x-clip">
                                    <div className="bg-primary">{children}</div>
                                </div>
                            </StripeProvider>
                        </ConsentManager>
                    </div>
                </MotionProvider>
            </body>
        </html>
    )
}
