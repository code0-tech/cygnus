import { buttonVariantField, DEFAULT_PAYMENT_PERIOD, DEFAULT_PRICING_CUSTOMER_TYPE, PAYMENT_PERIOD_OPTIONS, PRICING_CUSTOMER_TYPE_OPTIONS } from "@/fields/options"
import type { Field, SelectField } from "payload"

type PricingPackageName = "pro" | "max" | "custom"

interface PricingPackageFieldOptions {
    /** Default label and URL of the package button. */
    buttonDefaults?: { label: string; url: string }
    /** Allows the "Brand" button variant in addition to the standard variants. */
    includeBrandVariant?: boolean
    includeFeatures?: boolean
}

function featureListField(name: "features" | "missing", label: string): Field {
    return {
        name,
        label,
        type: "array",
        required: false,
        fields: [{ name: "text", type: "text", required: true, localized: true }],
    }
}

export function pricingPackageFields(name: PricingPackageName, label: string, { buttonDefaults, includeBrandVariant = false, includeFeatures = true }: PricingPackageFieldOptions = {}): Field {
    const featureFields: Field[] = includeFeatures ? [featureListField("features", "Features"), featureListField("missing", "Missing Features")] : []

    return {
        name,
        label,
        type: "group",
        fields: [
            ...featureFields,
            {
                name: "button",
                label: "Button",
                type: "group",
                fields: [
                    { name: "label", type: "text", required: false, localized: true, ...(buttonDefaults ? { defaultValue: buttonDefaults.label } : {}) },
                    { name: "url", type: "text", required: false, ...(buttonDefaults ? { defaultValue: buttonDefaults.url } : {}) },
                    buttonVariantField({ includeBrand: includeBrandVariant }),
                ],
            },
        ],
    }
}

/** Selects whether consumer or business prices are shown. */
export function pricingCustomerTypeField(): SelectField {
    return {
        name: "pricingCustomerType",
        label: "Price Audience",
        type: "select",
        required: true,
        defaultValue: DEFAULT_PRICING_CUSTOMER_TYPE,
        options: PRICING_CUSTOMER_TYPE_OPTIONS,
    }
}

export function pricingPeriodField(): SelectField {
    return {
        name: "pricingPeriod",
        label: "Pricing Period",
        type: "select",
        required: true,
        defaultValue: DEFAULT_PAYMENT_PERIOD,
        options: PAYMENT_PERIOD_OPTIONS,
    }
}

/** Price display copy shared by the full and the compact pricing block. */
export function pricingCopyFields(): Field[] {
    return [
        { name: "popularLabel", label: "Popular Label", type: "text", localized: true, defaultValue: "Popular" },
        { name: "customPricePrefix", label: "Custom Price Prefix", type: "text", localized: true, defaultValue: "from" },
        { name: "customPriceFrom", label: "Custom Starting Price", type: "number", min: 0, defaultValue: 49.9 },
        { name: "discountPrefix", label: "Discount Prefix", type: "text", localized: true, defaultValue: "-" },
    ]
}
