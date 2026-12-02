"use client"

import type { PaymentPeriod } from "@/lib/subscription/types"
import { HapticButtonLink } from "@/components/ui/HapticButtonLink"
import { Section } from "@/components/ui/Section"
import { FormattedText, getHeadingColorClassName } from "@/components/ui/FormattedText"
import { StableBadge } from "@/components/ui/StableBadge"
import { PopularBadge } from "@/components/subscription/PopularBadge"
import { Frame } from "@/components/ui/Frame"
import { SegmentedControl, SegmentedControlItem } from "@code0-tech/pictor"
import type { PricingLayoutBlock, SubscriptionConfigData } from "@/lib/cms"
import { type AppLocale, getIntlLocale } from "@/lib/i18n"
import { formatDiscountBadge } from "@/lib/subscription/calculator"
import { createSectionPricing, getDiscountRate } from "@/lib/subscription/sectionPricing"
import type { SubscriptionPriceCatalog } from "@/lib/subscription/prices"
import { cn } from "@/lib/utils"
import NumberFlow from "@number-flow/react"
import { IconCheck } from "@tabler/icons-react"
import { Fragment, useState } from "react"

interface PricingSectionProps {
    content?: PricingLayoutBlock | null
    locale: AppLocale
    subscriptionConfig: SubscriptionConfigData
    subscriptionPrices: SubscriptionPriceCatalog
}

export function PricingSection({ content, locale, subscriptionConfig, subscriptionPrices }: PricingSectionProps) {
    const [selectedPeriod, setSelectedPeriod] = useState<PaymentPeriod>("monthly")
    if (!content || !subscriptionConfig || !subscriptionPrices) return null
    const paymentPeriod = subscriptionConfig.paymentPeriod

    const { getPricing, getPeriodDiscount, getPeriodSuffix } = createSectionPricing({
        subscriptionConfig,
        subscriptionPrices,
        customerType: content.pricingCustomerType ?? "b2c",
    })
    const getPeriodBadge = (period: PaymentPeriod) => {
        const discount = getPeriodDiscount(period)
        return discount > 0 ? `-${formatDiscountBadge(discount, locale)}` : null
    }

    const periodOptions = [
        { value: "monthly", label: paymentPeriod.monthlyText, badge: getPeriodBadge("monthly") },
        { value: "quarterly", label: paymentPeriod.quarterlyText, badge: getPeriodBadge("quarterly") },
        { value: "yearly", label: paymentPeriod.yearlyText, badge: getPeriodBadge("yearly") },
    ] as const

    const periodSuffix = getPeriodSuffix(selectedPeriod)
    const proPricing = getPricing("pro", selectedPeriod)
    const maxPricing = getPricing("max", selectedPeriod)

    const pricingPackages = [
        {
            key: "pro",
            title: subscriptionConfig.plan.pro.title,
            description: subscriptionConfig.plan.pro.description,
            price: proPricing.totalPrice,
            pricing: proPricing,
            content: content.pro,
        },
        {
            key: "max",
            title: subscriptionConfig.plan.max.title,
            description: subscriptionConfig.plan.max.description,
            price: maxPricing.totalPrice,
            pricing: maxPricing,
            content: content.max,
        },
        {
            key: "custom",
            title: subscriptionConfig.plan.custom.title,
            description: subscriptionConfig.plan.custom.description,
            price: null,
            pricing: null,
            content: content.custom,
        },
    ]

    const comparisonCategories = content.comparisonCategories ?? []

    return (
        <Section
            showFunnel={false}
            animation={{ preset: "none" }}
            className="overflow-visible!"
        >
            <div className="flex w-full flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-2xl text-left">
                    <h2 className={cn("text-3xl font-extrabold leading-tight md:text-4xl", getHeadingColorClassName(content.sectionHeading))}>
                        {content.sectionHeading && <FormattedText text={content.sectionHeading} />}
                    </h2>
                </div>
                <SegmentedControl
                    type="single"
                    color="secondary"
                    aria-label={paymentPeriod.label}
                    value={selectedPeriod}
                    onValueChange={(value) => {
                        const option = periodOptions.find((option) => option.value === value)
                        if (option) setSelectedPeriod(option.value)
                    }}
                    className="grid! w-full max-w-full shrink-0 grid-cols-3! sm:w-auto [&>span]:min-w-0"
                >
                    {periodOptions.map((option) => (
                        <SegmentedControlItem key={option.value} value={option.value} className="w-full! min-w-0! px-3! py-2! text-xs! sm:min-w-40! sm:text-sm!">
                            <span className="flex min-w-0 items-center justify-center gap-2">
                                <span className="truncate">{option.label}</span>
                                {option.badge && (
                                    <StableBadge color="info" border className="shrink-0">
                                        {option.badge}
                                    </StableBadge>
                                )}
                            </span>
                        </SegmentedControlItem>
                    ))}
                </SegmentedControl>
            </div>

            <Frame className="w-full overflow-x-auto">
                <table className="w-full min-w-[850px] border-collapse text-left">
                    <thead>
                        <tr className="border-b border-white/10">
                            <th scope="col" className="w-[32%] px-6 py-6 align-bottom text-lg font-semibold text-white">{content.comparisonHeading}{content.comparisonIntro && <p className="mt-1 text-sm font-normal text-secondary">{content.comparisonIntro}</p>}</th>
                            {pricingPackages.map((pricingPackage) => {
                                const highlighted = pricingPackage.key === "max"
                                const discount = pricingPackage.pricing ? getDiscountRate(pricingPackage.pricing) : 0
                                return (
                                    <th key={pricingPackage.key} scope="col" className={cn("w-[22.6%] px-5 py-6 align-top", highlighted && "bg-white/[0.06]")}>
                                        <div className="flex min-h-7 items-center justify-between gap-2">
                                            <span className="text-lg font-semibold text-white">{pricingPackage.title}</span>
                                            {highlighted && <PopularBadge label={content.popularLabel} />}
                                        </div>
                                        {pricingPackage.price !== null ? <>
                                            <div className="mt-3 flex items-baseline gap-2 whitespace-nowrap">
                                                <NumberFlow value={pricingPackage.price} locales={getIntlLocale(locale)} format={{ style: "currency", currency: "EUR", trailingZeroDisplay: "stripIfInteger" }} className="text-3xl font-semibold text-white" />
                                                <span className="text-xs font-normal text-tertiary">{periodSuffix}</span>
                                            </div>
                                            {discount > 0 && <p className="mt-1 text-xs text-brand">{content.discountPrefix}{formatDiscountBadge(discount, locale)}</p>}
                                        </> : <p className="mt-3 flex items-baseline gap-2 text-3xl font-semibold text-white"><span className="text-sm font-normal">{content.customPricePrefix}</span><NumberFlow value={content.customPriceFrom ?? 0} locales={getIntlLocale(locale)} format={{ style: "currency", currency: "EUR", minimumFractionDigits: 2 }} /><span className="text-xs font-normal text-tertiary">{periodSuffix}</span></p>}
                                        {pricingPackage.description && <p className="mt-1 text-sm font-normal text-secondary">{pricingPackage.description}</p>}
                                        {pricingPackage.content?.button?.label?.trim() && pricingPackage.content.button.url?.trim() && <HapticButtonLink href={pricingPackage.content.button.url.trim()} variant={highlighted ? "white" : (pricingPackage.content.button.variant ?? "normal")} className="mt-4 w-full whitespace-nowrap">{pricingPackage.content.button.label.trim()}</HapticButtonLink>}
                                    </th>
                                )
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {comparisonCategories.map((category, categoryIndex) => <Fragment key={category.id ?? category.title}>
                            <tr>
                                <th scope="rowgroup" className="px-6 pt-5 pb-2 text-sm font-semibold text-white">{category.title}</th>
                                {pricingPackages.map((pricingPackage) => <td key={pricingPackage.key} className={cn("pt-5 pb-2", pricingPackage.key === "max" && "bg-white/[0.06]")} />)}
                            </tr>
                            {category.rows?.map((row, rowIndex) => <tr key={row.id ?? row.label} className={cn(rowIndex === (category.rows?.length ?? 0) - 1 && categoryIndex < comparisonCategories.length - 1 && "border-b border-white/[0.07]")}>
                                <th scope="row" className="px-6 py-3.5 text-sm font-normal text-secondary">{row.label}</th>
                                {pricingPackages.map((pricingPackage) => {
                                    const value = row[pricingPackage.key as "pro" | "max" | "custom"]
                                    return <td key={pricingPackage.key} className={cn("px-5 py-3.5 text-sm", pricingPackage.key === "max" && "bg-white/[0.06]")}>{value === "\u2713" ? <IconCheck aria-label={content.includedAriaLabel ?? ""} size={17} className="text-brand" /> : <span className="text-white">{value || content.emptyValue}</span>}</td>
                                })}
                            </tr>)}
                        </Fragment>)}
                    </tbody>
                </table>
            </Frame>
        </Section>
    )
}
