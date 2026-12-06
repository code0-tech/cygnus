"use client"

import { useReducedMotion } from "motion/react"

/**
 * MotionConfig reducedMotion="user" only switches off transform and layout animations; opacity fades keep running.
 * For reveals that would leave content invisible or half-visible for up to a second, so under reduced motion every
 * reveal and intro uses this instant transition instead: content is simply there. The server HTML is unchanged (the
 * preference is unknown there), so this causes no hydration mismatch.
 */
export const INSTANT_TRANSITION = { duration: 0, delay: 0 } as const

/** true when the visitor prefers reduced motion (null on the server counts as false). */
export function usePrefersReducedMotion() {
    return useReducedMotion() === true
}
