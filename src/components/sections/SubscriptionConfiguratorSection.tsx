"use client"

import { SubscriptionConfigurator, type SubscriptionOptionImageKey } from "@/components/subscription/SubscriptionConfigurator"
import { SubscriptionContent } from "@/components/subscription/SubscriptionContent"
import type { SubscriptionConfiguratorContent } from "@/lib/cms"
import type { AppLocale } from "@/lib/i18n"
import type { SubscriptionPriceCatalog } from "@/lib/subscription/prices"
import type { CheckoutPackages } from "@/lib/subscription/usagePackages"
import { useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"

type SubscriptionConfiguratorSectionProps = {
    locale: AppLocale
    content: SubscriptionConfiguratorContent
    subscriptionPrices: SubscriptionPriceCatalog
    checkoutPackages: CheckoutPackages
}

const EMPTY_SEARCH_PARAMS = new URLSearchParams()

/**
 * The page is statically rendered, so useSearchParams needs a Suspense boundary. The fallback renders the same
 * configurator from the CMS defaults, keeping it in the server HTML; on the client the boundary resolves and the
 * configurator remounts with the selection from the URL.
 */
export function SubscriptionConfiguratorSection(props: SubscriptionConfiguratorSectionProps) {
    return (
        <Suspense fallback={<SubscriptionConfiguratorLayout {...props} searchParams={EMPTY_SEARCH_PARAMS} />}>
            <SubscriptionConfiguratorWithSearchParams {...props} />
        </Suspense>
    )
}

function SubscriptionConfiguratorWithSearchParams(props: SubscriptionConfiguratorSectionProps) {
    const searchParams = useSearchParams()
    return <SubscriptionConfiguratorLayout {...props} searchParams={searchParams} />
}

function SubscriptionConfiguratorLayout({
    locale,
    content,
    subscriptionPrices,
    checkoutPackages,
    searchParams,
}: SubscriptionConfiguratorSectionProps & { searchParams: URLSearchParams }) {
    const [activeImageKey, setActiveImageKey] = useState<SubscriptionOptionImageKey>(() => {
        const customerType = searchParams.get("customerType")
        return customerType === "b2b" || customerType === "b2c" ? customerType : content.defaults.customerType
    })

    return (
        <div className="grid gap-16 lg:grid-cols-5">
            <SubscriptionContent activeImageKey={activeImageKey} content={content} />
            <SubscriptionConfigurator
                locale={locale}
                content={content}
                subscriptionPrices={subscriptionPrices}
                checkoutPackages={checkoutPackages}
                searchParams={searchParams}
                onActiveImageChangeAction={setActiveImageKey}
            />
        </div>
    )
}
