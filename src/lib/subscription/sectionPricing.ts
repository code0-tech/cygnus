import type { SubscriptionConfigData } from "@/lib/cms"
import { getPaymentPeriodSuffix, resolveCheckoutPricing } from "@/lib/subscription/calculator"
import type { SubscriptionPriceCatalog } from "@/lib/subscription/prices"
import type { PaymentPeriod, SubscriptionCustomerType } from "@/lib/subscription/types"
import type { CheckoutPackages } from "@/lib/subscription/usagePackages"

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
    checkoutPackages,
}: {
    subscriptionConfig: SubscriptionConfigData
    subscriptionPrices: SubscriptionPriceCatalog
    customerType: SubscriptionCustomerType
    checkoutPackages?: CheckoutPackages | null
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

    /** Entry price of the custom plan: the smallest AI token and workflow execution packages of the customer type. */
    const getCustomPricing = (period: PaymentPeriod) => {
        const minimumQuantities = checkoutPackages?.quantitySteps[customerType]
        return resolveCheckoutPricing({
            aiTokensParam: String(minimumQuantities?.aiTokens[0] ?? 0),
            checkoutPackages,
            customerTypeParam: customerType,
            deploymentTypeParam: subscriptionConfig.defaults.deployment,
            fallbackPeriodSuffix: subscriptionConfig.paymentPeriod.monthlyPeriodSuffix,
            paymentPeriodParam: period,
            planParam: "custom",
            subscriptionConfig,
            subscriptionPrices,
            workflowExecutionsParam: String(minimumQuantities?.workflowExecutions[0] ?? 0),
        }).pricing
    }

    return {
        getPricing,
        getCustomPricing,
        /** Discount of the given period, measured on the Pro plan. */
        getPeriodDiscount: (period: PaymentPeriod) => getDiscountRate(getPricing("pro", period)),
        getPeriodSuffix: (period: PaymentPeriod) => getPaymentPeriodSuffix(period, subscriptionConfig.paymentPeriod),
    }
}
