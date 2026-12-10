/** Height of a logo with the reference aspect ratio; other logos get the same area, not the same height. */
export const LOGO_BASE_HEIGHT = 28
/** Aspect ratio (width / height) of a typical wordmark, which keeps exactly the base height. */
const REFERENCE_ASPECT_RATIO = 3
const MIN_LOGO_HEIGHT = 20
const MAX_LOGO_HEIGHT = 44

/**
 * Display height that gives every logo roughly the same visual area: compact logos grow, wide wordmarks shrink.
 * Height = base × √(reference ratio ÷ logo ratio), clamped so extreme ratios stay readable. Without known dimensions
 * the logo keeps the base height.
 */
export function getLogoDisplayHeight(width?: number | null, height?: number | null) {
    if (!width || !height || width <= 0 || height <= 0) return LOGO_BASE_HEIGHT

    const aspectRatio = width / height
    const normalizedHeight = LOGO_BASE_HEIGHT * Math.sqrt(REFERENCE_ASPECT_RATIO / aspectRatio)
    return Math.round(Math.min(MAX_LOGO_HEIGHT, Math.max(MIN_LOGO_HEIGHT, normalizedHeight)))
}
