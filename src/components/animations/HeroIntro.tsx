"use client"

import { dur, ease } from "@/lib/motion"
import { m as motion } from "motion/react"
import type { ReactNode } from "react"

interface HeroIntroItemProps {
    children: ReactNode
    delay: number
    as?: "div" | "p"
    className?: string
}

/**
 * One step of the hero intro: fades in and rises 10px on mount. The hero is above the fold, so this plays on load
 * instead of on scroll, which keeps the order fixed.
 */
export function HeroIntroItem({ children, delay, as = "div", className }: HeroIntroItemProps) {
    const Component = motion[as]

    return (
        <Component className={className} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: dur.base, ease, delay }}>
            {children}
        </Component>
    )
}
