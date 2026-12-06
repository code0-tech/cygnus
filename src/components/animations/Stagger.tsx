"use client"

import { dur, ease, stagger } from "@/lib/motion"
import { m as motion, type Variants } from "motion/react"
import type { CSSProperties, ReactNode } from "react"
import { INSTANT_TRANSITION, usePrefersReducedMotion } from "@/components/animations/reducedMotion"

interface StaggerContainerProps {
    children: ReactNode
    className?: string
    delayChildren?: number
    staggerChildren?: number
    disabled?: boolean
}

interface StaggerItemProps {
    children: ReactNode
    className?: string
    as?: "div" | "h1" | "h2" | "h3" | "p" | "ul"
    y?: number
    duration?: number
    style?: CSSProperties
}

export function StaggerContainer({ children, className, delayChildren = stagger(0), staggerChildren = stagger(1, 0), disabled = false }: StaggerContainerProps) {
    const reduced = usePrefersReducedMotion()
    const variants: Variants = {
        hidden: {},
        show: { transition: reduced ? INSTANT_TRANSITION : { staggerChildren, delayChildren } },
    }

    return (
        <motion.div
            className={className}
            variants={variants}
            initial={disabled ? false : "hidden"}
            whileInView={disabled ? undefined : "show"}
            viewport={disabled ? undefined : { once: true, amount: 0.25 }}
        >
            {children}
        </motion.div>
    )
}

// Headlines reveal slower than body text and buttons.
const HEADLINE_TAGS = new Set<StaggerItemProps["as"]>(["h1", "h2", "h3"])

export function StaggerItem({ children, className, as = "div", y = 14, duration = HEADLINE_TAGS.has(as) ? dur.reveal : dur.base, style }: StaggerItemProps) {
    const Component = motion[as]
    const reduced = usePrefersReducedMotion()
    const variants: Variants = {
        hidden: { opacity: 0, y },
        show: { opacity: 1, y: 0, transition: reduced ? INSTANT_TRANSITION : { duration, ease } },
    }

    return (
        <Component variants={variants} className={className} style={style}>
            {children}
        </Component>
    )
}
