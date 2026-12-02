import type { Field } from "payload"

const GLOW_COLORS = ["pink", "brand", "aqua", "blue", "magenta", "lime", "yellow", "neutral"] as const
export type GlowColor = (typeof GLOW_COLORS)[number]

const GLOW_COLOR_LABELS: Record<GlowColor, string> = {
    pink: "Pink",
    brand: "Brand",
    aqua: "Aqua",
    blue: "Blue",
    magenta: "Magenta",
    lime: "Lime",
    yellow: "Yellow",
    neutral: "Neutral",
}

/** Multi-select of theme colors for a soft background glow; several colors blend into a gradient. */
export function glowColorsField({ defaultColor }: { defaultColor: GlowColor }): Field {
    return {
        name: "glowColors",
        label: "Glow Colors",
        type: "select",
        hasMany: true,
        required: false,
        defaultValue: [defaultColor],
        options: GLOW_COLORS.map((value) => ({ label: GLOW_COLOR_LABELS[value], value })),
        admin: {
            description: "Colors of the soft glow behind the content. Several colors blend into a gradient from left to right.",
        },
    }
}
