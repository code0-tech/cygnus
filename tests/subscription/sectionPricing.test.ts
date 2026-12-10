import assert from "node:assert/strict"
import test from "node:test"
import { createSectionPricing, getDiscountRate } from "@/lib/subscription/sectionPricing"
import { SUBSCRIPTION_PRICE_LOOKUP_KEYS, type SubscriptionPriceCatalog, type SubscriptionPriceLookupKey } from "@/lib/subscription/prices"

const stripeAmounts: Partial<Record<SubscriptionPriceLookupKey, string>> = {
    pro_selfhosted_personal_monthly: "1500",
    pro_selfhosted_personal_quarterly: "4050",
    pro_selfhosted_personal_yearly: "15000",
    max_selfhosted_personal_monthly: "3000",
    max_selfhosted_personal_quarterly: "8100",
    max_selfhosted_personal_yearly: "30000",
}

const subscriptionPrices = Object.fromEntries(
    SUBSCRIPTION_PRICE_LOOKUP_KEYS.map((lookupKey) => {
        const period = lookupKey.split("_").at(-1)
        return [
            lookupKey,
            {
                currency: "eur",
                id: `price_${lookupKey}`,
                interval: period === "yearly" ? "year" : "month",
                intervalCount: period === "quarterly" ? 3 : 1,
                lookupKey,
                productName: lookupKey,
                unitAmountDecimal: stripeAmounts[lookupKey] ?? (lookupKey.startsWith("custom_ai_tokens") ? "0.001" : "1"),
            },
        ]
    })
) as SubscriptionPriceCatalog

const subscriptionConfig = {
    defaults: { customerType: "b2c", deployment: "self_hosted", paymentPeriod: { b2b: "monthly", b2c: "monthly" } },
    paymentPeriod: {
        monthlyPeriodSuffix: "per month",
        monthlyText: "Monthly",
        quarterlyPeriodSuffix: "per quarter",
        quarterlyText: "Quarterly",
        yearlyPeriodSuffix: "per year",
        yearlyText: "Yearly",
    },
    plan: {
        pro: { title: "Pro" },
        max: { title: "Max" },
        custom: { title: "Custom" },
    },
} as never

test("discount rate is the discounted share of the regular price and never negative", () => {
    assert.equal(getDiscountRate({ totalBeforeDiscount: 200, totalPrice: 150 }), 0.25)
    assert.equal(getDiscountRate({ totalBeforeDiscount: 100, totalPrice: 100 }), 0)
    assert.equal(getDiscountRate({ totalBeforeDiscount: 100, totalPrice: 120 }), 0)
    assert.equal(getDiscountRate({ totalBeforeDiscount: 0, totalPrice: 0 }), 0)
})

test("section pricing resolves plan prices, period discounts and suffixes", () => {
    const { getPricing, getPeriodDiscount, getPeriodSuffix } = createSectionPricing({ subscriptionConfig, subscriptionPrices, customerType: "b2c" })

    assert.equal(getPricing("pro", "monthly").totalPrice, 15)
    assert.equal(getPricing("max", "quarterly").totalPrice, 81)

    // Quarterly: 40.50 instead of 3 × 15 = 45. Yearly: 150 instead of 12 × 15 = 180.
    assert.equal(getPeriodDiscount("monthly"), 0)
    assert.equal(getPeriodDiscount("quarterly"), 0.1)
    assert.equal(getPeriodDiscount("yearly"), 1 / 6)

    assert.equal(getPeriodSuffix("monthly"), "per month")
    assert.equal(getPeriodSuffix("quarterly"), "per quarter")
    assert.equal(getPeriodSuffix("yearly"), "per year")
})

test("custom section pricing starts at the smallest usage packages and reports its period discount", () => {
    const checkoutPackages = {
        quantitySteps: {
            b2c: { aiTokens: [1_000_000, 5_000_000], workflowExecutions: [10_000, 50_000] },
            b2b: { aiTokens: [5_000_000], workflowExecutions: [50_000] },
        },
        planQuantities: {
            pro: { aiTokens: 2_000_000, workflowExecutions: 20_000 },
            max: { aiTokens: 10_000_000, workflowExecutions: 100_000 },
        },
    }
    const discountedPrices = {
        ...subscriptionPrices,
        custom_ai_tokens_selfhosted_personal_quarterly: { ...subscriptionPrices.custom_ai_tokens_selfhosted_personal_quarterly, unitAmountDecimal: "0.0027" },
        custom_workflow_executions_selfhosted_personal_quarterly: { ...subscriptionPrices.custom_workflow_executions_selfhosted_personal_quarterly, unitAmountDecimal: "2.7" },
    }
    const { getCustomPricing } = createSectionPricing({ subscriptionConfig, subscriptionPrices: discountedPrices, customerType: "b2c", checkoutPackages })

    // Monthly: 1,000,000 × 0.001 ct + 10,000 × 1 ct = 110 €.
    const monthly = getCustomPricing("monthly")
    assert.equal(monthly.totalPrice, 110)
    assert.equal(getDiscountRate(monthly), 0)

    // Quarterly: 2,700 ct + 27,000 ct = 297 € instead of 3 × 110 € = 330 €.
    const quarterly = getCustomPricing("quarterly")
    assert.equal(quarterly.totalPrice, 297)
    assert.equal(quarterly.totalBeforeDiscount, 330)
    assert.ok(Math.abs(getDiscountRate(quarterly) - 0.1) < 1e-9)
})
