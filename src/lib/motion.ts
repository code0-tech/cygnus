/**
 * Motion tokens for Motion (JS). Mirror of the CSS tokens in src/app/(landing)/globals.css (--ease-out, --dur-*,
 * --stagger); change both together.
 * - fast:   hover and color changes
 * - base:   reveals and open/close of panels and menus
 * - reveal: headlines
 */
export const ease = [0.19, 1, 0.22, 1] as const

export const dur = { fast: 0.15, base: 0.4, reveal: 0.9 }

/** Delay of the i-th item in a staggered reveal (in seconds). `step` defaults to the --stagger token (60ms). */
export const stagger = (i: number, start = 0.1, step = 0.06) => start + i * step

/**
 * Hero intro timeline in seconds. The H1 (RevealHeadline, word by word from `headline`) comes first, then subline,
 * badge and buttons, and the background gradient last.
 * Lives here, not in a "use client" module: the server-rendered HeroSection reads it, and a client module would only
 * hand it a client reference instead of the values.
 */
export const HERO_SEQUENCE = {
    headline: 0.3,
    subline: 0.45,
    badge: 0.55,
    /** First button; every further button follows `buttonStep` later. */
    button: 0.6,
    buttonStep: 0.05,
    gradient: 0.9,
} as const
