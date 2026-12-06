"use client"

import { ease } from "@/lib/motion"
import { m as motion } from "motion/react"
import type { CSSProperties, ReactNode } from "react"
import { INSTANT_TRANSITION, usePrefersReducedMotion } from "@/components/animations/reducedMotion"

const POP_DURATION = 0.3

/** Small status mark (check, cross) that pops in once scrolled into view: scale 0.6 → 1 with a fade. */
export function PopIn({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
    const reduced = usePrefersReducedMotion()
    return (
        <motion.span
            className={className}
            initial={{ opacity: 0, scale: 0.6 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "0px 0px -10% 0px" }}
            transition={reduced ? INSTANT_TRANSITION : { duration: POP_DURATION, ease, delay }}
        >
            {children}
        </motion.span>
    )
}

/** Fades in once scrolled into view, e.g. a highlight behind content that has already appeared. */
export function FadeInView({ delay = 0, duration, className, style }: { delay?: number; duration: number; className?: string; style?: CSSProperties }) {
    const reduced = usePrefersReducedMotion()
    return (
        <motion.div
            aria-hidden="true"
            className={className}
            style={style}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: "0px 0px -10% 0px" }}
            transition={reduced ? INSTANT_TRANSITION : { duration, ease, delay }}
        />
    )
}
