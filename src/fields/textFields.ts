import type { ArrayField, TextareaField, TextField } from "payload"

interface LocalizedTextFieldOptions {
    description?: string
    label?: string
    required?: boolean
}

function localizedField<TType extends "text" | "textarea">(type: TType, name: string, { description, label, required = false }: LocalizedTextFieldOptions) {
    return {
        name,
        ...(label === undefined ? {} : { label }),
        type,
        required,
        localized: true,
        ...(description === undefined ? {} : { admin: { description } }),
    }
}

/** Localized single-line heading. */
export function headingField(options: LocalizedTextFieldOptions = {}): TextField {
    return localizedField("text", "heading", options)
}

/** Localized subheading, rendered as a single-line text or a textarea. */
export function subheadingField({ type = "text", ...options }: LocalizedTextFieldOptions & { type?: "text" | "textarea" } = {}): TextField | TextareaField {
    return type === "textarea" ? localizedField("textarea", "subheading", options) : localizedField("text", "subheading", options)
}

/** Required localized card or item title. */
export function titleField(options: Omit<LocalizedTextFieldOptions, "required"> = {}): TextField {
    return localizedField("text", "title", { ...options, required: true })
}

/** Localized multi-line description. */
export function descriptionField(options: LocalizedTextFieldOptions = {}): TextareaField {
    return localizedField("textarea", "description", options)
}

interface UiLabelFieldOptions {
    description?: string
    label?: string
}

/** Required localized UI copy with an English default value. */
export function uiLabelField(name: string, defaultValue: string, { description, label }: UiLabelFieldOptions = {}): TextField {
    return {
        name,
        ...(label === undefined ? {} : { label }),
        type: "text",
        required: true,
        localized: true,
        defaultValue,
        ...(description === undefined ? {} : { admin: { description } }),
    }
}

/** Builds required localized UI copy fields from a name/default map, preserving declaration order. */
export function uiLabelFields(defaults: Record<string, string>): TextField[] {
    return Object.entries(defaults).map(([name, defaultValue]) => uiLabelField(name, defaultValue))
}

/** Shared expand/collapse labels used by list-style action blocks. */
export const SHOW_MORE_LABEL_DEFAULTS = {
    showAllLabel: "Show all",
    showLessLabel: "Show less",
} as const

/** Optional list of localized text rows, e.g. rotating hero texts. */
export function textsField(): ArrayField {
    return {
        name: "texts",
        label: "Texts",
        type: "array",
        required: false,
        fields: [{ name: "text", type: "text", required: true, localized: true }],
    }
}

/** Localized bullet points stored as a multi-value text field. */
export function bulletPointsField(): TextField {
    return {
        name: "bulletPoints",
        label: "Bullet Points",
        type: "text",
        required: false,
        hasMany: true,
        localized: true,
    }
}
