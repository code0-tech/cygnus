"use client"

import { dur, ease, stagger } from "@/lib/motion"
import { m as motion } from "motion/react"
import type { CSSProperties, ReactNode } from "react"

type RevealTag = "div" | "p" | "h2" | "h3" | "ul" | "li" | "article"

interface RevealProps {
    children: ReactNode
    /** Position within its group, counted from 0. Sets the delay via stagger(i, start). */
    i?: number
    /** Delay of the first item in the group, in seconds. */
    start?: number
    as?: RevealTag
    className?: string
    style?: CSSProperties
}

const HIDDEN = { opacity: 0, y: 8, filter: "blur(4px)" }
// transitionEnd drops the filter once visible: even blur(0px) keeps a filter on the element, which would make it the
// containing block for fixed descendants and keep an extra compositing layer alive.
const SHOWN = { opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }
const VIEWPORT = { once: true, margin: "0px 0px -10% 0px" }

/**
 * Shared scroll reveal for card groups: fades in with an 8px rise and a light blur, staggered by the motion tokens.
 * Only opacity, transform and filter animate, so revealing never triggers layout.
 */
export function Reveal({ children, i = 0, start = 0.1, as = "div", className, style }: RevealProps) {
    const Component = motion[as]

    return (
        <Component
            className={className}
            style={style}
            initial={HIDDEN}
            whileInView={SHOWN}
            transition={{ duration: dur.base, ease, delay: stagger(i, start) }}
            viewport={VIEWPORT}
        >
            {children}
        </Component>
    )
}
