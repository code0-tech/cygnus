import { colorField, type ColorFieldConfig } from "@mvriu5/payload-color-picker"
import type { GroupField, TextField } from "payload"

/** Optional localized badge above the hero heading and the URL it links to. */
export function heroBadgeFields(): TextField[] {
    return [
        { name: "badge", type: "text", required: false, localized: true },
        { name: "badge_link", type: "text", required: false },
    ]
}

type GrainientColorName = "color1" | "color2" | "color3" | "backgroundColor"
type GrainientColorOverrides = Partial<Pick<ColorFieldConfig, "admin" | "defaultValue" | "label">>

interface GrainientColorsFieldOptions {
    /** Color slots in display order. Defaults to all three gradient colors plus the background color. */
    colors?: GrainientColorName[]
    description?: string
    label?: string
    name?: string
    overrides?: Partial<Record<GrainientColorName, GrainientColorOverrides>>
}

const ALL_GRAINIENT_COLORS: GrainientColorName[] = ["color1", "color2", "color3", "backgroundColor"]

/** Group of optional color pickers for the animated grainient background. */
export function grainientColorsField({
    colors = ALL_GRAINIENT_COLORS,
    description,
    label = "Grainient Colors",
    name = "grainientColors",
    overrides = {},
}: GrainientColorsFieldOptions = {}): GroupField {
    return {
        name,
        label,
        type: "group",
        ...(description === undefined ? {} : { admin: { description } }),
        fields: colors.map((colorName) => colorField({ name: colorName, required: false, ...overrides[colorName] })),
    }
}
