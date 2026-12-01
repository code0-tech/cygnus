import { MotionProvider } from "@/components/providers/MotionProvider"
import { DEFAULT_LOCALE, isSupportedLocale } from "@/lib/i18n"
import { createMetadata } from "@/lib/siteConfig"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import { headers } from "next/headers"
import { ReactNode } from "react"
import "./globals.css"

const inter = Inter({ style: "normal", weight: ["400", "600", "800"], subsets: ["latin"] })

export const metadata: Metadata = createMetadata()

export default async function RootLayout({ children }: { children: ReactNode }) {
    const requestLocale = (await headers()).get("x-app-locale")
    const lang = requestLocale && isSupportedLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE

    return (
        <html lang={lang} data-scroll-behavior="smooth">
            <body className={`${inter.className} tracking-[-0.5px] leading-normal bg-primary`}>
                <MotionProvider>
                    <div className={"bg-primary"}>{children}</div>
                </MotionProvider>
            </body>
        </html>
    )
}
