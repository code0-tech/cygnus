import type { ActionPreviewTileData } from "@/components/sections/client/ActionPreviewWall"
import type { AppLocale } from "@/lib/i18n"
import type { CSSProperties } from "react"

export interface ActionPreviewDisplayProps {
    actions: ActionPreviewTileData[]
    locale: AppLocale
}

/** Neutral fallback when an action has no brand colour, like ActionCard. */
const NEUTRAL_ACCENT = "var(--color-secondary)"
export const SURFACE = "bg-light shadow-[inset_0_1px_1px_#bfbfbf1a]"
export const FOCUS_RING = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"

export const accentOf = (action: ActionPreviewTileData) => action.brandColor?.trim() || NEUTRAL_ACCENT
export const actionHref = (action: ActionPreviewTileData, locale: AppLocale) => `/${locale}/actions/${action.slug}`

/** Soft brand-coloured light behind a tile's icon. */
export function glow(accent: string, position = "50% 35%", strength = 28): CSSProperties {
    return { background: `radial-gradient(circle at ${position}, color-mix(in oklab, ${accent} ${strength}%, transparent), transparent 65%)` }
}
