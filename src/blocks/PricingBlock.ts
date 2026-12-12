import { pricingCopyFields, pricingCustomerTypeField, pricingPackageFields } from "@/fields/pricingPackageFields"
import { sectionFields } from "@/fields/sectionFields"
import type { Block } from "payload"

const PRICING_PACKAGE_OPTIONS = { includeBrandVariant: true, includeFeatures: false }

export const PricingBlock: Block = {
    slug: "pricing",
    labels: {
        singular: "Pricing",
        plural: "Pricing Blocks",
    },
    fields: [
        pricingCustomerTypeField(),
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
        ...pricingCopyFields(),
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
        pricingPackageFields("pro", "Pro", { ...PRICING_PACKAGE_OPTIONS, buttonDefaults: { label: "Get Pro", url: "/subscription" } }),
        pricingPackageFields("max", "Max", { ...PRICING_PACKAGE_OPTIONS, buttonDefaults: { label: "Get Max", url: "/subscription" } }),
        pricingPackageFields("custom", "Custom", { ...PRICING_PACKAGE_OPTIONS, buttonDefaults: { label: "Contact sales", url: "/contact" } }),
    ],
}
