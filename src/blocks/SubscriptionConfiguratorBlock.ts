import { DEFAULT_PAYMENT_PERIOD, DEFAULT_PRICING_CUSTOMER_TYPE, PAYMENT_PERIOD_OPTIONS, PRICING_CUSTOMER_TYPE_OPTIONS } from "@/fields/options"
import type { Block, GroupField } from "payload"

function usageDefaultsField(name: "usageB2C" | "usageB2B", label: string): GroupField {
    return {
        name,
        label,
        type: "group",
        fields: [
            { name: "workflowExecutions", label: "Workflow Executions", type: "number", min: 1 },
            { name: "aiTokens", label: "AI Tokens", type: "number", min: 1 },
        ],
    }
}

export const SubscriptionConfiguratorBlock: Block = {
    slug: "subscriptionConfigurator",
    labels: {
        singular: "Subscription Configurator",
        plural: "Subscription Configurator Blocks",
    },
    fields: [
        {
            name: "selectionDefaults",
            label: "Selection Defaults",
            type: "group",
            admin: { description: "Used only when the URL does not specify the corresponding option." },
            fields: [
                {
                    name: "customerType",
                    label: "Customer Type",
                    type: "select",
                    enumName: "subscription_config_customer_type_default",
                    defaultValue: DEFAULT_PRICING_CUSTOMER_TYPE,
                    options: PRICING_CUSTOMER_TYPE_OPTIONS,
                },
                {
                    name: "plan",
                    label: "Plan",
                    type: "select",
                    enumName: "subscription_config_plan_default",
                    defaultValue: "custom",
                    options: [
                        { label: "Pro", value: "pro" },
                        { label: "Max", value: "max" },
                        { label: "Custom", value: "custom" },
                    ],
                },
                {
                    name: "deployment",
                    label: "Deployment",
                    type: "select",
                    enumName: "subscription_config_deployment_default",
                    defaultValue: "self_hosted",
                    options: [
                        { label: "Self-hosted", value: "self_hosted" },
                        { label: "Cloud", value: "cloud" },
                    ],
                },
                {
                    name: "paymentPeriodB2C",
                    label: "Personal Payment Period",
                    type: "select",
                    enumName: "subscription_config_period_b2c_default",
                    defaultValue: DEFAULT_PAYMENT_PERIOD,
                    options: PAYMENT_PERIOD_OPTIONS,
                },
                {
                    name: "paymentPeriodB2B",
                    label: "Business Payment Period",
                    type: "select",
                    enumName: "subscription_config_period_b2b_default",
                    defaultValue: DEFAULT_PAYMENT_PERIOD,
                    options: PAYMENT_PERIOD_OPTIONS,
                },
                usageDefaultsField("usageB2C", "Personal Usage Defaults"),
                usageDefaultsField("usageB2B", "Business Usage Defaults"),
            ],
        },
        {
            name: "pageIntro",
            label: "Page Intro",
            type: "group",
            fields: [
                {
                    name: "heading",
                    type: "text",
                    required: false,
                    localized: true,
                    defaultValue: "Configure your setup before you talk pricing.",
                },
                {
                    name: "description",
                    type: "textarea",
                    required: false,
                    localized: true,
                    defaultValue:
                        "Pick your operating model, customer shape, and usage pattern. The right-hand side updates into a purchase-ready configuration flow instead of a generic pricing table.",
                },
            ],
        },
    ],
}
