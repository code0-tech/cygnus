const GLOW_COLORS = ["pink", "brand", "aqua", "blue", "magenta", "lime", "yellow", "neutral"] as const
type GlowColor = (typeof GLOW_COLORS)[number]

function toCssColor(glowColor: GlowColor) {
    return glowColor === "neutral" ? "white" : `var(--bg-${glowColor})`
}

/**
 * Background of a glow layer: one color fills it, several blend into a gradient from left to right.
 * Falls back to the given colors when nothing is selected, so existing content keeps its previous look.
 */
export function getGlowBackground(glowColors: readonly GlowColor[] | null | undefined, fallback: readonly GlowColor[]) {
    const colors = (glowColors?.length ? glowColors : fallback).map(toCssColor)
    return colors.length === 1 ? colors[0] : `linear-gradient(90deg, ${colors.join(", ")})`
}
