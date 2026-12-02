/**
 * Pictor's inner top highlight as an overlay, for cards whose background is covered by full-size layers
 * (e.g. a Grainient canvas) that would hide the card's own inset box-shadow.
 */
export function SurfaceHighlight() {
    return <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 rounded-[inherit] shadow-[inset_0_1px_1px_#bfbfbf1a]" />
}
