/**
 * Motion tokens for Motion (JS). Mirror of the CSS tokens in src/app/(landing)/globals.css (--ease-out, --dur-*,
 * --stagger); change both together.
 * - fast:   hover and color changes
 * - base:   reveals and open/close of panels and menus
 * - reveal: headlines
 */
export const ease = [0.19, 1, 0.22, 1] as const

export const dur = { fast: 0.15, base: 0.4, reveal: 0.9 }

/** Delay of the i-th item in a staggered reveal (in seconds). */
export const stagger = (i: number, start = 0.1) => start + i * 0.06
