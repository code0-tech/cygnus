// Colors shared by the WebGL Grainient and its CSS placeholder. Kept free of ogl so the placeholder can use them
// without pulling the WebGL library into the initial bundle.

export type GrainientPalette = {
    color1: string
    color2: string
    color3: string
    backgroundColor?: string
}

export const DEFAULT_GRAINIENT_PALETTE = {
    color1: "#13102d",
    color2: "#72f896",
    color3: "#7472f8",
    backgroundColor: "#13102d",
} as const satisfies Required<GrainientPalette>

/**
 * A static CSS approximation of the shader: the two accent colors as soft blobs over the dark base. Shown until the
 * WebGL version has loaded, and kept underneath it.
 */
export function getGrainientPlaceholderBackground({ color1, color2, color3, backgroundColor }: Required<GrainientPalette>) {
    return [
        `radial-gradient(ellipse 70% 80% at 18% 28%, ${color2}, transparent 70%)`,
        `radial-gradient(ellipse 75% 85% at 82% 72%, ${color3}, transparent 70%)`,
        `linear-gradient(135deg, ${color1}, ${backgroundColor})`,
    ].join(", ")
}
