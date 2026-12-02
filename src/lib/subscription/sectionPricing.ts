import type { SubscriptionConfigData } from "@/lib/cms"
import { getPaymentPeriodSuffix, resolveCheckoutPricing } from "@/lib/subscription/calculator"
import type { SubscriptionPriceCatalog } from "@/lib/subscription/prices"
import type { PaymentPeriod, SubscriptionCustomerType } from "@/lib/subscription/types"

type PlanWithPrice = "pro" | "max"

/** Share of the regular price that is discounted, between 0 and 1. */
export function getDiscountRate(pricing: { totalBeforeDiscount: number; totalPrice: number }) {
    if (pricing.totalBeforeDiscount <= 0) return 0
    return Math.max(0, (pricing.totalBeforeDiscount - pricing.totalPrice) / pricing.totalBeforeDiscount)
}

/**
 * Display pricing for the pricing sections: plan prices per payment period without usage add-ons.
 * The values are previews for marketing pages; checkout computes the binding amounts.
 */
export function createSectionPricing({
    subscriptionConfig,
    subscriptionPrices,
    customerType,
}: {
    subscriptionConfig: SubscriptionConfigData
    subscriptionPrices: SubscriptionPriceCatalog
    customerType: SubscriptionCustomerType
}) {
    const getPricing = (plan: PlanWithPrice, period: PaymentPeriod) =>
        resolveCheckoutPricing({
            aiTokensParam: null,
            customerTypeParam: customerType,
            fallbackPeriodSuffix: subscriptionConfig.paymentPeriod.monthlyPeriodSuffix,
            paymentPeriodParam: period,
            planParam: plan,
            subscriptionConfig,
            subscriptionPrices,
            workflowExecutionsParam: null,
        }).pricing

    return {
        getPricing,
        /** Discount of the given period, measured on the Pro plan. */
        getPeriodDiscount: (period: PaymentPeriod) => getDiscountRate(getPricing("pro", period)),
        getPeriodSuffix: (period: PaymentPeriod) => getPaymentPeriodSuffix(period, subscriptionConfig.paymentPeriod),
    }
}
