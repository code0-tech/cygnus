import ConsentManager from "@/components/providers/ConsentManager"
import { MotionProvider } from "@/components/providers/MotionProvider"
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

// On-demand ISR for public pages. Next Draft Mode bypasses it for editor previews.
export const revalidate = 300

export function generateStaticParams() {
    return []
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
    const { locale: requestedLocale } = await params
    const locale = isSupportedLocale(requestedLocale) ? requestedLocale : DEFAULT_LOCALE

    return (
        <html lang={locale} data-scroll-behavior="smooth">
            <body className={`${inter.className} tracking-[-0.5px] leading-normal bg-primary`}>
                <MotionProvider>
                    <div className={"bg-primary"}>
                        <ConsentManager locale={locale}>
                            <div className="relative bg-primary overflow-x-clip">
                                <div className="bg-primary">{children}</div>
                            </div>
                        </ConsentManager>
                    </div>
                </MotionProvider>
            </body>
        </html>
    )
}
