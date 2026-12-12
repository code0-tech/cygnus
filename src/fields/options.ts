import type { OptionObject, SelectField } from "payload"

/*
 * Shared select options. The order and values of these arrays define Postgres enum values, so changing them requires a
 * migration. Labels only affect the admin UI.
 */

const BUTTON_VARIANT_OPTIONS: OptionObject[] = [
    { label: "None", value: "none" },
    { label: "Normal", value: "normal" },
    { label: "Outlined", value: "outlined" },
    { label: "Filled", value: "filled" },
]

const BUTTON_VARIANT_OPTIONS_WITH_BRAND: OptionObject[] = [...BUTTON_VARIANT_OPTIONS, { label: "Brand", value: "brand" }]

const DEFAULT_BUTTON_VARIANT = "normal"

export const IMAGE_MASK_OPTIONS: OptionObject[] = [
    { label: "Top", value: "top" },
    { label: "Right", value: "right" },
    { label: "Bottom", value: "bottom" },
    { label: "Left", value: "left" },
]

export const IMAGE_FIT_OPTIONS: OptionObject[] = [
    { label: "Fill the area (crops the image)", value: "cover" },
    { label: "Fit inside the area (keeps the aspect ratio)", value: "contain" },
]

export const PAYMENT_PERIOD_OPTIONS: OptionObject[] = [
    { label: "Monthly", value: "monthly" },
    { label: "Quarterly", value: "quarterly" },
    { label: "Yearly", value: "yearly" },
]

export const DEFAULT_PAYMENT_PERIOD = "monthly"

export const PRICING_CUSTOMER_TYPE_OPTIONS: OptionObject[] = [
    { label: "Personal (B2C)", value: "b2c" },
    { label: "Business (B2B)", value: "b2b" },
]

export const DEFAULT_PRICING_CUSTOMER_TYPE = "b2c"

interface ButtonVariantFieldOptions {
    includeBrand?: boolean
    required?: boolean
}

export function buttonVariantField({ includeBrand = false, required = false }: ButtonVariantFieldOptions = {}): SelectField {
    return {
        name: "variant",
        type: "select",
        required,
        defaultValue: DEFAULT_BUTTON_VARIANT,
        options: includeBrand ? BUTTON_VARIANT_OPTIONS_WITH_BRAND : BUTTON_VARIANT_OPTIONS,
    }
}
