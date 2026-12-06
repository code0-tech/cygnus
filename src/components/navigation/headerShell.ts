/*
 * Header pill when scrolled: a glass layer (tint + backdrop blur) and a border layer, shrunk by animating their left/right
 * insets. Deliberately no transform on these layers: scaleX distorts the border radius into an ellipse and thins the side
 * borders, and Safari does not clip a transformed backdrop-filter layer to its rounded corners, so the blurred hero shows
 * through at a corner. The glass fades in and out with opacity instead of switching classes, so both directions are soft.
 * 70% tint keeps the bright hero gradient from shining through as blotches.
 */
export const GLASS_LAYER_CLASS_NAME = "pointer-events-none absolute inset-0 rounded-[1.375rem] bg-primary/70 backdrop-blur-lg"
export const BORDER_LAYER_CLASS_NAME = "pointer-events-none absolute inset-0 z-10 rounded-[1.375rem] border border-white/5"
