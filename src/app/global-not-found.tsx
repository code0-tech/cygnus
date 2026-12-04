import { StatusPage } from "@/components/status/StatusPage"
import { DEFAULT_LOCALE } from "@/lib/i18n"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./(landing)/globals.css"

const inter = Inter({ style: "normal", weight: ["400", "600", "800"], subsets: ["latin"] })

export const metadata: Metadata = {
    title: "404 | CodeZero",
    robots: { index: false, follow: false },
}

export default function GlobalNotFound() {
    return (
        <html lang={DEFAULT_LOCALE}>
            <body className={`${inter.className} tracking-[-0.5px] leading-normal bg-primary`}>
                <StatusPage code="404" locale={DEFAULT_LOCALE} />
            </body>
        </html>
    )
}
