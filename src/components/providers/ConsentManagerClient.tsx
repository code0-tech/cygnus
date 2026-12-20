"use client"

import { ConsentManagerProvider, type ConsentManagerOptions, useConsentManager } from "@c15t/nextjs/headless"

import { type Theme, ConsentBanner } from "@c15t/nextjs"
import dynamic from "next/dynamic"
import { ReactNode } from "react"
import { gtag } from "@c15t/scripts/google-tag"

const LazyConsentDialog = dynamic(() => import("./LazyConsentDialog"), { ssr: false })

const consentTheme = {
    consentActions: {
        accept: {
            variant: "primary",
            mode: "filled",
        },
        customize: {
            variant: "neutral",
            mode: "ghost",
        },
    },
    slots: {
        consentBannerTitle: "text-white!",
        consentBannerDescription: "text-secondary! [&_a]:text-brand!",
        consentBannerCard: "bg-primary! border-white/5!",
        consentBannerFooter: "bg-primary! border-white/5!",
        consentDialogTitle: "text-white!",
        consentDialogDescription: "text-secondary! [&_a]:text-brand!",
        consentDialogCard: "bg-primary! border-white/5!",
        consentWidgetFooter: "w-full! flex-col! items-stretch! [&_button]:w-full!",
        consentWidgetFooterSubGroup: "w-full! flex-col! items-stretch!",
        consentWidgetAccordion:
            "[--consent-widget-accordion-background-color:color-mix(in_oklab,var(--color-primary)_50%,transparent)] [--consent-widget-accordion-background-color-dark:color-mix(in_oklab,var(--color-primary)_50%,transparent)] [--consent-widget-accordion-background-hover:color-mix(in_oklab,var(--color-primary)_65%,transparent)] [--consent-widget-accordion-background-hover-dark:color-mix(in_oklab,var(--color-primary)_65%,transparent)] [--consent-widget-accordion-border-color:rgb(255_255_255_/0.05)] [--consent-widget-accordion-border-color-dark:rgb(255_255_255_/0.05)] [--consent-widget-accordion-text-color:rgb(255_255_255)] [--consent-widget-accordion-text-color-dark:rgb(255_255_255)] [--consent-widget-accordion-content-color:rgb(255_255_255_/0.75)] [--consent-widget-accordion-content-color-dark:rgb(255_255_255_/0.75)]",
        buttonPrimary:
            "bg-white/90! hover:bg-white! text-primary! rounded-xl! px-4! border-0! ring-0! shadow-none! outline-none! focus-visible:outline-none! focus-visible:ring-0! focus-visible:ring-transparent!",
        buttonSecondary:
            "text-brand! bg-brand/10! hover:bg-brand/20! rounded-xl! px-4! border-0! ring-0! shadow-none! outline-none! focus-visible:outline-none! focus-visible:ring-0! focus-visible:ring-transparent!",
        toggle: "group data-[state=checked]:bg-brand! [&>span]:bg-white! [&>span]:rounded-full!",
    },
} satisfies Theme

interface ConsentManagerClientProps {
    children: ReactNode
    preview?: boolean
    gaMeasurementId?: string
    legalLinks: NonNullable<ConsentManagerOptions["legalLinks"]>
    i18n: NonNullable<ConsentManagerOptions["i18n"]>
}

function ConsentDialogSlot() {
    const { activeUI } = useConsentManager()
    if (activeUI !== "dialog") return null

    return <LazyConsentDialog legalLinks={["privacyPolicy", "termsOfService"]} />
}

export function ConsentManagerClient({ preview, children, gaMeasurementId, legalLinks, i18n }: ConsentManagerClientProps) {
    return (
        <ConsentManagerProvider
            options={{
                mode: "offline",
                theme: consentTheme,
                scripts:
                    !preview && gaMeasurementId
                        ? [
                              gtag({
                                  id: gaMeasurementId,
                                  category: "measurement",
                              }),
                          ]
                        : [],
                consentCategories: ["necessary", "measurement", "marketing"],
                legalLinks,
                i18n,
            }}
        >
            {!preview && (
                <ConsentBanner legalLinks={["privacyPolicy", "termsOfService"]} layout={[["reject", "customize"], "accept"]} primaryButton="accept" />
            )}
            <ConsentDialogSlot />
            {children}
        </ConsentManagerProvider>
    )
}
