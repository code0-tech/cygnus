import { cn } from "@/lib/utils"
import { m as motion, type Transition } from "motion/react"

/** Spring without overshoot (~400ms), shared with the accordion panel so icon and content move together. */
export const PLUS_MINUS_SPRING: Transition = { type: "spring", stiffness: 500, damping: 45 }

// Without fill-box, SVG transforms pivot around the viewBox origin (0,0) instead of each stroke's centre.
const STROKE_ORIGIN = { transformOrigin: "50% 50%", transformBox: "fill-box" } as const

// Tabler plus/minus geometry (24px viewBox, stroke 2), so the icon matches the rest of the icon set.
const HORIZONTAL = "M5 12h14"
const VERTICAL = "M12 5v14"

// CSS fallback for <details> accordions, which have no React state: driven by the parent `group`'s open state.
const CSS_TRANSITION = "transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0"

interface PlusMinusIconProps {
    /** Controlled state, animated with Motion. Leave undefined to follow a parent `group` <details> via CSS. */
    open?: boolean
    className?: string
}

/**
 * "+" that springs into "−": the horizontal stroke turns 180°, the vertical one turns 80° while shrinking to nothing.
 * Closing runs the exact reverse.
 */
export function PlusMinusIcon({ open, className }: PlusMinusIconProps) {
    const svgProps = {
        "aria-hidden": true,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        className: cn("size-4 shrink-0", className),
    } as const

    if (open === undefined) {
        return (
            <svg {...svgProps}>
                <path d={HORIZONTAL} style={STROKE_ORIGIN} className={cn(CSS_TRANSITION, "group-open:rotate-180")} />
                <path d={VERTICAL} style={STROKE_ORIGIN} className={cn(CSS_TRANSITION, "group-open:rotate-80 group-open:scale-0")} />
            </svg>
        )
    }

    return (
        <svg {...svgProps}>
            <motion.path d={HORIZONTAL} style={STROKE_ORIGIN} initial={false} animate={{ rotate: open ? 180 : 0 }} transition={PLUS_MINUS_SPRING} />
            <motion.path
                d={VERTICAL}
                style={STROKE_ORIGIN}
                initial={false}
                animate={{ scale: open ? 0 : 1, rotate: open ? 80 : 0 }}
                transition={PLUS_MINUS_SPRING}
            />
        </svg>
    )
}
