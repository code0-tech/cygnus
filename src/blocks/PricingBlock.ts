import { sectionFields } from "@/fields/sectionFields"
import type { Block, Field } from "payload"

function pricingButtonField(name: "pro" | "max" | "custom", label: string, defaults: { label: string; url: string }): Field {
    return {
        name,
        label,
        type: "group",
        fields: [
            {
                name: "button",
                label: "Button",
                type: "group",
                fields: [
                    { name: "label", type: "text", required: false, localized: true, defaultValue: defaults.label },
                    { name: "url", type: "text", required: false, defaultValue: defaults.url },
                    {
                        name: "variant",
                        type: "select",
                        required: false,
                        defaultValue: "normal",
                        options: [
                            { label: "None", value: "none" },
                            { label: "Normal", value: "normal" },
                            { label: "Outlined", value: "outlined" },
                            { label: "Filled", value: "filled" },
                            { label: "Brand", value: "brand" },
                        ],
                    },
                ],
            },
        ],
    }
}

export const PricingBlock: Block = {
    slug: "pricing",
    labels: {
        singular: "Pricing",
        plural: "Pricing Blocks",
    },
    fields: [
        {
            name: "pricingCustomerType",
            label: "Price Audience",
            type: "select",
            required: true,
            defaultValue: "b2c",
            options: [
                { label: "Personal (B2C)", value: "b2c" },
                { label: "Business (B2B)", value: "b2b" },
            ],
        },
        sectionFields({ headingDefaultValue: "**Your pricing for Enterprise,**\\nlicensed per workspace." }),
        {
            name: "comparisonHeading",
            label: "Comparison Heading",
            type: "text",
            localized: true,
            defaultValue: "Compare plans",
        },
        {
            name: "comparisonIntro",
            label: "Comparison Intro",
            type: "text",
            localized: true,
            defaultValue: "Quotas reset monthly from your order date.",
        },
        { name: "popularLabel", label: "Popular Label", type: "text", localized: true, defaultValue: "Popular" },
        { name: "customPricePrefix", label: "Custom Price Prefix", type: "text", localized: true, defaultValue: "from" },
        { name: "customPriceFrom", label: "Custom Starting Price", type: "number", min: 0, defaultValue: 49.9 },
        { name: "discountPrefix", label: "Discount Prefix", type: "text", localized: true, defaultValue: "-" },
        { name: "includedAriaLabel", label: "Included Feature Label", type: "text", localized: true, defaultValue: "Included" },
        { name: "emptyValue", label: "Empty Value", type: "text", localized: true, defaultValue: "—" },
        {
            name: "comparisonCategories",
            label: "Comparison Categories",
            type: "array",
            defaultValue: [
                { title: "Usage", rows: [
                    { label: "Workflow executions per month", pro: "2,000", max: "25,000", custom: "Configurable" },
                    { label: "AI tokens per month", pro: "500k", max: "4M", custom: "Configurable" },
                ] },
                { title: "Build", rows: [
                    { label: "Visual flow builder", pro: "\u2713", max: "\u2713", custom: "\u2713" },
                    { label: "AI agents with MCP & multi-agent", pro: "\u2713", max: "\u2713", custom: "\u2713" },
                    { label: "Files in flows", pro: "\u2713", max: "\u2713", custom: "\u2713" },
                ] },
                { title: "Run & debug", rows: [
                    { label: "Deterministic replay", pro: "\u2713", max: "\u2713", custom: "\u2713" },
                    { label: "Eject as binary / WASM", pro: "\u2713", max: "\u2713", custom: "\u2713" },
                ] },
                { title: "Support", rows: [
                    { label: "[SUPPORT LEVEL]", pro: "\u2014", max: "\u2014", custom: "\u2014" },
                ] },
            ],
            fields: [
                { name: "title", label: "Category", type: "text", required: true, localized: true },
                {
                    name: "rows",
                    label: "Rows",
                    type: "array",
                    fields: [
                        { name: "label", label: "Row label", type: "text", required: true, localized: true },
                        { name: "pro", label: "Pro value", type: "text", localized: true },
                        { name: "max", label: "Max value", type: "text", localized: true },
                        { name: "custom", label: "Custom value", type: "text", localized: true },
                    ],
                },
            ],
        },
        pricingButtonField("pro", "Pro", { label: "Get Pro", url: "/subscription" }),
        pricingButtonField("max", "Max", { label: "Get Max", url: "/subscription" }),
        pricingButtonField("custom", "Custom", { label: "Contact sales", url: "/contact" }),
    ],
}
