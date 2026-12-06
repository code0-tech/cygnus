"use client"

import { dur, ease } from "@/lib/motion"
import { m as motion, type Variants } from "motion/react"
import type { ReactNode } from "react"
import { INSTANT_TRANSITION, usePrefersReducedMotion } from "@/components/animations/reducedMotion"

type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6"

interface RevealHeadlineProps {
    as?: HeadingTag
    /** Headline as stored in the CMS: `**…**` marks a highlighted part, `\n` (or a literal "\n") a line break. */
    text: string
    /** Delay before the first word, in seconds. Hero H1: 0.3, section headings: 0.15. */
    delayStart?: number
    className?: string
    /** Render the final state without animating, e.g. for content that is always on screen. */
    disabled?: boolean
}

const WORD_STAGGER = 0.06
const HIGHLIGHT_PATTERN = /(\*\*.*?\*\*)/g
const LINE_BREAK_PATTERN = /(\\n|\r\n|\n|\r)/g
const LINE_BREAK = /^(\\n|\r\n|\n|\r)$/

// Own variant names, so a surrounding StaggerContainer ("hidden"/"show") does not drive the words.
const HEADING_VARIANTS: Variants = { revealHidden: {}, revealShown: {} }

function wordVariants(delayStart: number, reduced: boolean): Variants {
    return {
        revealHidden: { opacity: 0, y: "50%", rotateX: -45 },
        revealShown: (index: number) => ({
            opacity: 1,
            y: 0,
            rotateX: 0,
            transition: reduced ? INSTANT_TRANSITION : { duration: dur.reveal, ease, delay: delayStart + index * WORD_STAGGER },
        }),
    }
}

// Same parsing as FormattedText, so CMS markup renders identically.
function isHighlighted(part: string) {
    return part.startsWith("**") && part.endsWith("**") && part.length > 4
}

/** The headline as read by screen readers: markup removed, line breaks as spaces. */
export function getHeadlinePlainText(text: string) {
    return text
        .split(HIGHLIGHT_PATTERN)
        .map((part) => (isHighlighted(part) ? part.slice(2, -2) : part))
        .join("")
        .replace(LINE_BREAK_PATTERN, " ")
        .replace(/\s+/g, " ")
        .trim()
}

/**
 * Headline whose words flip up one after another when scrolled into view.
 *
 * The heading carries the full text as aria-label; the animated word spans are aria-hidden. The text stays in the DOM
 * (and the server HTML) for search engines. Only opacity and transforms animate, so the layout never shifts.
 *
 * A highlighted part (`**…**`) moves as one unit: all its words share one delay. Its words are still separate
 * inline-blocks, because a single inline-block could not wrap and a long highlight would overflow on mobile.
 */
export function RevealHeadline({ as = "h2", text, delayStart = 0.15, className, disabled = false }: RevealHeadlineProps) {
    const Heading = motion[as]
    const variants = wordVariants(delayStart, usePrefersReducedMotion())
    const nodes: ReactNode[] = []
    let unitIndex = 0

    const renderWords = (value: string, index: number, keyPrefix: string) =>
        value.split(/(\s+)/).map((token, tokenIndex) => {
            if (!token) return null
            // Plain spaces between the inline-blocks keep the normal line-break opportunities.
            if (/^\s+$/.test(token)) return " "
            return (
                <motion.span
                    key={`${keyPrefix}-${tokenIndex}`}
                    aria-hidden="true"
                    custom={index}
                    variants={variants}
                    style={{ display: "inline-block", position: "relative", whiteSpace: "pre" }}
                >
                    {token}
                </motion.span>
            )
        })

    text.split(HIGHLIGHT_PATTERN).forEach((part, partIndex) => {
        const highlighted = isHighlighted(part)
        const value = highlighted ? part.slice(2, -2) : part

        value.split(LINE_BREAK_PATTERN).forEach((linePart, lineIndex) => {
            const key = `${partIndex}-${lineIndex}`
            if (LINE_BREAK.test(linePart)) {
                nodes.push(<br key={key} />)
                return
            }
            if (!linePart) return

            if (highlighted) {
                nodes.push(
                    <span key={key} className="text-white">
                        {renderWords(linePart, unitIndex, key)}
                    </span>
                )
                unitIndex += 1
                return
            }

            // Plain text: every word is its own unit with its own delay.
            linePart.split(/(\s+)/).forEach((token, tokenIndex) => {
                if (!token) return
                if (/^\s+$/.test(token)) {
                    nodes.push(" ")
                    return
                }
                nodes.push(...renderWords(token, unitIndex, `${key}-${tokenIndex}`))
                unitIndex += 1
            })
        })
    })

    return (
        <Heading
            aria-label={getHeadlinePlainText(text)}
            className={className}
            style={{ perspective: "600px" }}
            variants={HEADING_VARIANTS}
            initial={disabled ? false : "revealHidden"}
            animate={disabled ? "revealShown" : undefined}
            whileInView={disabled ? undefined : "revealShown"}
            viewport={disabled ? undefined : { once: true, margin: "0px 0px -10% 0px" }}
        >
            {nodes}
        </Heading>
    )
}
