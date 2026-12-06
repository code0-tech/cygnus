import { FadeInView } from "@/components/animations/PopIn"
import { Reveal } from "@/components/animations/Reveal"
import { PopularBadge } from "@/components/subscription/PopularBadge"
import { PictorCard } from "@/components/ui/PictorCard"
import { HapticButtonLink } from "@/components/ui/HapticButtonLink"
import { Section } from "@/components/ui/Section"
import type { SmallPricingLayoutBlock, SubscriptionConfigData } from "@/lib/cms"
import { type AppLocale, getIntlLocale } from "@/lib/i18n"
import { formatDiscountBadge } from "@/lib/subscription/calculator"
import { createSectionPricing, getDiscountRate } from "@/lib/subscription/sectionPricing"
import type { SubscriptionPriceCatalog } from "@/lib/subscription/prices"
import type { CheckoutPackages } from "@/lib/subscription/usagePackages"
import { BUILD_UP_HIGHLIGHT_DURATION, getBuildUpTimeline } from "@/lib/tableBuildUp"
import { cn } from "@/lib/utils"
import NumberFlow from "@number-flow/react"

interface SmallPricingSectionProps {
    content?: SmallPricingLayoutBlock | null
    locale: AppLocale
    subscriptionConfig: SubscriptionConfigData
    subscriptionPrices: SubscriptionPriceCatalog
    checkoutPackages?: CheckoutPackages | null
}

export function SmallPricingSection({ content, locale, subscriptionConfig, subscriptionPrices, checkoutPackages }: SmallPricingSectionProps) {
    if (!content || !subscriptionConfig || !subscriptionPrices) return null
    const selectedPeriod = content.pricingPeriod
    const { getPricing, getPeriodDiscount, getPeriodSuffix } = createSectionPricing({
        subscriptionConfig,
        subscriptionPrices,
        customerType: content.pricingCustomerType ?? "b2c",
    })

    const periodSuffix = getPeriodSuffix(selectedPeriod)
    const proPricing = getPricing("pro", selectedPeriod)
    const maxPricing = getPricing("max", selectedPeriod)
    const pricingPackages = [
        { key: "pro", title: subscriptionConfig.plan.pro.title, description: subscriptionConfig.plan.pro.description, price: proPricing.totalPrice, discount: getDiscountRate(proPricing) },
        { key: "max", title: subscriptionConfig.plan.max.title, description: subscriptionConfig.plan.max.description, price: maxPricing.totalPrice, discount: getDiscountRate(maxPricing) },
        { key: "custom", title: subscriptionConfig.plan.custom.title, description: subscriptionConfig.plan.custom.description, price: null, discount: 0 },
    ] as const
    const formatQuantity = (value: number) => new Intl.NumberFormat(getIntlLocale(locale), { notation: "compact", maximumFractionDigits: 1 }).format(value)
    const copy = content.copy
    const periodSavings = (copy?.periodSavingsText ?? "")
        .replaceAll("{quarterly}", formatDiscountBadge(getPeriodDiscount("quarterly"), locale))
        .replaceAll("{yearly}", formatDiscountBadge(getPeriodDiscount("yearly"), locale))
    // Same build-up as the pricing table: the cells (three plans + "not sure") rise in turn, the featured plan's tint last.
    const timeline = getBuildUpTimeline(pricingPackages.length + 1)

    return (
        <Section
            heading={content.sectionHeading}
            funnelType={content.sectionLayout ?? "center"}
            animation={{ preset: "none" }}
        >
            <PictorCard className="relative mx-auto w-full max-w-6xl overflow-hidden p-2!">
                <div className="grid grid-cols-1 gap-0 md:grid-cols-2 xl:grid-cols-4">
                    {pricingPackages.map((pricingPackage, index) => {
                        const highlighted = pricingPackage.key === "max"
                        const discount = pricingPackage.discount
                        const quantities = pricingPackage.key !== "custom" ? checkoutPackages?.planQuantities[pricingPackage.key] : null
                        return (
                            <Reveal
                                key={pricingPackage.key}
                                blur={false}
                                {...timeline.row(index)}
                                className={cn(
                                    "relative isolate flex min-h-[220px] min-w-0 flex-col rounded-2xl p-5 sm:p-6",
                                    !highlighted && "transition-colors duration-(--dur-fast) ease-out hover:bg-white/[0.03] motion-reduce:transition-none"
                                )}
                            >
                                {highlighted && (
                                    <FadeInView
                                        delay={timeline.highlightDelay}
                                        duration={BUILD_UP_HIGHLIGHT_DURATION}
                                        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-white/[0.06]"
                                    />
                                )}
                                <div className="flex items-start justify-between gap-2">
                                    <h3 className="typo-card-title text-white">{pricingPackage.title}</h3>
                                    {highlighted && <PopularBadge label={copy?.popularLabel} />}
                                </div>
                                {pricingPackage.description && <p className="mt-1 text-sm leading-5 text-secondary">{pricingPackage.description}</p>}
                                <div className="mt-auto pt-6">
                                    <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
                                        {pricingPackage.price !== null ? (
                                            <NumberFlow value={pricingPackage.price} locales={getIntlLocale(locale)} format={{ style: "currency", currency: "EUR", trailingZeroDisplay: "stripIfInteger" }} className="text-3xl font-semibold text-white" />
                                        ) : <><span className="text-sm text-secondary">{copy?.customPricePrefix ?? ""}</span><NumberFlow value={copy?.customPriceFrom ?? 0} locales={getIntlLocale(locale)} format={{ style: "currency", currency: "EUR", minimumFractionDigits: 2 }} className="text-3xl font-semibold text-white" /></>}
                                        <span className="text-sm text-tertiary">{periodSuffix}</span>
                                        {discount > 0 && <span className="text-xs text-brand">{copy?.discountPrefix ?? ""}{formatDiscountBadge(discount, locale)}</span>}
                                    </div>
                                    {quantities && <p className="mt-4 text-sm text-secondary">{formatQuantity(quantities.workflowExecutions)} {copy?.workflowUnitLabel ?? ""} {copy?.usageSeparator ?? ""} {formatQuantity(quantities.aiTokens)} {copy?.aiTokensUnitLabel ?? ""}</p>}
                                    {pricingPackage.key === "custom" && <p className="mt-4 text-sm text-secondary">{copy?.customUsageText ?? ""}</p>}
                                </div>
                            </Reveal>
                        )
                    })}
                    <Reveal blur={false} {...timeline.row(pricingPackages.length)} className="flex min-h-[220px] min-w-0 flex-col p-5 sm:p-6">
                        <h3 className="typo-card-title text-white">{copy?.notSureTitle ?? ""}</h3>
                        <p className="mt-1 text-sm leading-5 text-secondary">{copy?.notSureDescription ?? ""}</p>
                        <div className="mt-auto pt-6">
                            <HapticButtonLink href={copy?.detailsUrl ?? ""} variant="white" className="w-full">{copy?.detailsButtonLabel ?? ""}</HapticButtonLink>
                            <p className="mt-3 text-center text-xs text-tertiary">{periodSavings}</p>
                        </div>
                    </Reveal>
                </div>
            </PictorCard>
        </Section>
    )
}
