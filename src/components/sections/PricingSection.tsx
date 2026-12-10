"use client"

import { PopIn } from "@/components/animations/PopIn"
import { Reveal } from "@/components/animations/Reveal"
import type { PaymentPeriod } from "@/lib/subscription/types"
import { HapticButtonLink } from "@/components/ui/HapticButtonLink"
import { Section } from "@/components/ui/Section"
import { StableBadge } from "@/components/ui/StableBadge"
import { PopularBadge } from "@/components/subscription/PopularBadge"
import { PictorCard } from "@/components/ui/PictorCard"
import { SegmentedControl, SegmentedControlItem } from "@code0-tech/pictor"
import type { PricingLayoutBlock, SubscriptionConfigData } from "@/lib/cms"
import { type AppLocale, getIntlLocale } from "@/lib/i18n"
import { formatDiscountBadge } from "@/lib/subscription/calculator"
import { createSectionPricing, getDiscountRate } from "@/lib/subscription/sectionPricing"
import type { SubscriptionPriceCatalog } from "@/lib/subscription/prices"
import type { CheckoutPackages } from "@/lib/subscription/usagePackages"
import { BUILD_UP_HIGHLIGHT_DURATION, BUILD_UP_ROW_HOVER, getBuildUpTimeline } from "@/lib/tableBuildUp"
import { cn } from "@/lib/utils"
import { useInView } from "motion/react"
import NumberFlow from "@number-flow/react"
import { IconCheck } from "@tabler/icons-react"
import { Fragment, useRef, useState, type CSSProperties } from "react"

interface PricingSectionProps {
    content?: PricingLayoutBlock | null
    locale: AppLocale
    subscriptionConfig: SubscriptionConfigData
    subscriptionPrices: SubscriptionPriceCatalog
    checkoutPackages: CheckoutPackages
}

export function PricingSection({ content, locale, subscriptionConfig, subscriptionPrices, checkoutPackages }: PricingSectionProps) {
    const [selectedPeriod, setSelectedPeriod] = useState<PaymentPeriod>("monthly")
    const tableRef = useRef<HTMLTableElement>(null)
    const tableInView = useInView(tableRef, { once: true, margin: "0px 0px -10% 0px" })
    if (!content || !subscriptionConfig || !subscriptionPrices) return null
    const paymentPeriod = subscriptionConfig.paymentPeriod

    const customerType = content.pricingCustomerType ?? "b2c"
    const { getPricing, getCustomPricing, getPeriodDiscount, getPeriodSuffix } = createSectionPricing({
        subscriptionConfig,
        subscriptionPrices,
        customerType,
        checkoutPackages,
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
    const customPricing = getCustomPricing(selectedPeriod)

    const pricingPackages = [
        {
            key: "pro",
            title: subscriptionConfig.plan.pro.title,
            description: subscriptionConfig.plan.pro.description,
            price: proPricing.totalPrice,
            pricing: proPricing,
            content: content.pro,
            discount: getDiscountRate(proPricing),
        },
        {
            key: "max",
            title: subscriptionConfig.plan.max.title,
            description: subscriptionConfig.plan.max.description,
            price: maxPricing.totalPrice,
            pricing: maxPricing,
            content: content.max,
            discount: getDiscountRate(maxPricing),
        },
        {
            key: "custom",
            title: subscriptionConfig.plan.custom.title,
            description: subscriptionConfig.plan.custom.description,
            price: customPricing.totalPrice,
            pricing: customPricing,
            content: content.custom,
            discount: getDiscountRate(customPricing),
        },
    ]

    const comparisonCategories = content.comparisonCategories ?? []

    // Header, then each category and its rows.
    const rowCount = 1 + comparisonCategories.reduce((sum, category) => sum + 1 + (category.rows?.length ?? 0), 0)
    const timeline = getBuildUpTimeline(rowCount)
    let rowIndex = 0
    const nextRow = () => timeline.row(rowIndex++)
    // The featured column is tinted per cell (the table has no fixed layout, so an overlay would not line up). The tint
    // fades in as a background-color transition once the table is in view, as the last step of the build-up.
    const highlightStyle: CSSProperties = { transitionDuration: `${BUILD_UP_HIGHLIGHT_DURATION}s`, transitionDelay: `${timeline.highlightDelay}s` }
    const highlightClassName = cn("transition-[background-color] ease-out motion-reduce:transition-none", tableInView ? "bg-white/[0.06]" : "bg-transparent")
    const highlightCell = (key: string) => (key === "max" ? { className: highlightClassName, style: highlightStyle } : { className: undefined, style: undefined })

    type PricingPackage = (typeof pricingPackages)[number]
    const renderPlanHeader = (pricingPackage: PricingPackage) => {
        const highlighted = pricingPackage.key === "max"
        const discount = pricingPackage.discount
        const button = pricingPackage.content?.button
        const buttonLabel = button?.label?.trim()
        const buttonUrl = button?.url?.trim()
        return (
            <>
                <div className="flex min-h-7 items-center justify-between gap-2">
                    <span className="text-lg font-semibold text-white">{pricingPackage.title}</span>
                    {(discount > 0 || highlighted) && (
                        <div className="flex shrink-0 items-center gap-2">
                            {discount > 0 && (
                                <span className="text-xs font-normal whitespace-nowrap text-brand">
                                    {content.discountPrefix}
                                    {formatDiscountBadge(discount, locale)}
                                </span>
                            )}
                            {highlighted && <PopularBadge label={content.popularLabel} />}
                        </div>
                    )}
                </div>
                <div className="mt-3 flex items-baseline gap-2 whitespace-nowrap">
                    {pricingPackage.key === "custom" && <span className="shrink-0 text-sm font-normal text-secondary">{content.customPricePrefix}</span>}
                    <NumberFlow
                        value={pricingPackage.price}
                        locales={getIntlLocale(locale)}
                        format={{ style: "currency", currency: "EUR", trailingZeroDisplay: "stripIfInteger" }}
                        className="text-3xl font-semibold text-white"
                    />
                    <span className="text-xs font-normal text-tertiary">{periodSuffix}</span>
                </div>
                {pricingPackage.description && <p className="mt-1 text-sm font-normal text-secondary">{pricingPackage.description}</p>}
                {buttonLabel && buttonUrl && (
                    <HapticButtonLink href={buttonUrl} variant={highlighted ? "white" : (button?.variant ?? "normal")} className="mt-4 w-full whitespace-nowrap">
                        {buttonLabel}
                    </HapticButtonLink>
                )}
            </>
        )
    }
    const renderValue = (value: string | null | undefined, markDelay?: number) =>
        value === "\u2713" ? (
            <PopIn delay={markDelay} className="inline-flex align-middle">
                <IconCheck aria-label={content.includedAriaLabel ?? ""} size={17} className="text-brand" />
            </PopIn>
        ) : (
            <span className="text-white">{value || content.emptyValue}</span>
        )

    const periodControl = (
        <SegmentedControl
            type="single"
            color="secondary"
            aria-label={paymentPeriod.label}
            value={selectedPeriod}
            onValueChange={(value) => {
                const option = periodOptions.find((option) => option.value === value)
                if (option) setSelectedPeriod(option.value)
            }}
            className="grid! w-full max-w-full shrink-0 grid-cols-3! lg:w-auto [&>span]:min-w-0"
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
    )

    return (
        <Section heading={content.sectionHeading} funnelType="left" headerAction={periodControl} headerActionBreakpoint="lg" animation={{ preset: "none" }} className="overflow-visible!">
            {/* overflow-y-hidden: with overflow-x auto the y axis would become auto too, and rows rising in from 8px below
                would briefly show a vertical scrollbar. */}
            <div className="hidden w-full lg:block">
                <PictorCard className="w-full overflow-x-auto overflow-y-hidden p-0!">
                    <table ref={tableRef} className="w-full min-w-[850px] border-collapse text-left">
                        <thead>
                            <Reveal as="tr" blur={false} {...nextRow()} className="border-b border-white/10">
                                <th scope="col" className="w-[32%] px-6 py-6 align-bottom text-lg font-semibold text-white">
                                    {content.comparisonHeading}
                                    {content.comparisonIntro && <p className="mt-1 text-sm font-normal text-secondary">{content.comparisonIntro}</p>}
                                </th>
                                {pricingPackages.map((pricingPackage) => (
                                    <th
                                        key={pricingPackage.key}
                                        scope="col"
                                        className={cn("w-[22.6%] px-5 py-6 align-top font-normal", highlightCell(pricingPackage.key).className)}
                                        style={highlightCell(pricingPackage.key).style}
                                    >
                                        {renderPlanHeader(pricingPackage)}
                                    </th>
                                ))}
                            </Reveal>
                        </thead>
                        <tbody>
                            {comparisonCategories.map((category, categoryIndex) => (
                                <Fragment key={category.id ?? category.title}>
                                    <Reveal as="tr" blur={false} {...nextRow()}>
                                        <th scope="rowgroup" className="px-6 pt-5 pb-2 text-sm font-semibold text-white">
                                            {category.title}
                                        </th>
                                        {pricingPackages.map((pricingPackage) => (
                                            <td key={pricingPackage.key} className={cn("pt-5 pb-2", highlightCell(pricingPackage.key).className)} style={highlightCell(pricingPackage.key).style} />
                                        ))}
                                    </Reveal>
                                    {category.rows?.map((row, indexInCategory) => {
                                        const rowMotion = nextRow()
                                        const markDelay = timeline.markDelay(rowMotion.i)
                                        return (
                                            <Reveal
                                                key={row.id ?? row.label}
                                                as="tr"
                                                blur={false}
                                                {...rowMotion}
                                                className={cn(
                                                    BUILD_UP_ROW_HOVER,
                                                    indexInCategory === (category.rows?.length ?? 0) - 1 && categoryIndex < comparisonCategories.length - 1 && "border-b border-white/[0.07]"
                                                )}
                                            >
                                                <th scope="row" className="px-6 py-3.5 text-sm font-normal text-secondary">
                                                    {row.label}
                                                </th>
                                                {pricingPackages.map((pricingPackage) => {
                                                    const value = row[pricingPackage.key as "pro" | "max" | "custom"]
                                                    return (
                                                        <td
                                                            key={pricingPackage.key}
                                                            className={cn("px-5 py-3.5 text-sm", highlightCell(pricingPackage.key).className)}
                                                            style={highlightCell(pricingPackage.key).style}
                                                        >
                                                            {renderValue(value, markDelay)}
                                                        </td>
                                                    )
                                                })}
                                            </Reveal>
                                        )
                                    })}
                                </Fragment>
                            ))}
                        </tbody>
                    </table>
                </PictorCard>
            </div>

            {/* Below lg the table would need horizontal scrolling: each plan becomes a card with its own comparison list. */}
            <div className="grid w-full gap-4 md:grid-cols-2 lg:hidden">
                {pricingPackages.map((pricingPackage, index) => (
                    <Reveal key={pricingPackage.key} blur={false} i={index} className="min-w-0">
                        <PictorCard className={cn("h-full p-5!", pricingPackage.key === "max" && "bg-white/[0.06]!")}>
                            <div className="relative z-10">
                                {renderPlanHeader(pricingPackage)}
                                {comparisonCategories.length > 0 && (
                                    <div className="mt-6 flex flex-col gap-5 border-t border-white/10 pt-5">
                                        {comparisonCategories.map((category) => (
                                            <div key={category.id ?? category.title}>
                                                <h3 className="text-sm font-semibold text-white">{category.title}</h3>
                                                <dl className="mt-2 flex flex-col">
                                                    {category.rows?.map((row) => (
                                                        <div key={row.id ?? row.label} className="flex items-center justify-between gap-4 py-2 text-sm">
                                                            <dt className="min-w-0 text-secondary">{row.label}</dt>
                                                            <dd className="shrink-0 text-right">{renderValue(row[pricingPackage.key as "pro" | "max" | "custom"])}</dd>
                                                        </div>
                                                    ))}
                                                </dl>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </PictorCard>
                    </Reveal>
                ))}
            </div>
        </Section>
    )
}
