"use client"

import { ActionIcon } from "@/components/actions/ActionIcon"
import { Reveal } from "@/components/animations/Reveal"
import { usePrefersReducedMotion } from "@/components/animations/reducedMotion"
import { accentOf, actionHref, FOCUS_RING, glow, SURFACE, type ActionPreviewDisplayProps } from "@/components/sections/client/actionPreviewShared"
import { cn } from "@/lib/utils"
import { IconArrowRight, IconArrowUpRight } from "@tabler/icons-react"
import { AnimatePresence, m as motion, useInView } from "motion/react"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"

const SPOTLIGHT_INTERVAL_MS = 3500
const SPOTLIGHT_PICKER_LIMIT = 10

interface ActionPreviewSpotlightProps extends ActionPreviewDisplayProps {
    viewActionLabel: string
    allActionsLabel: string
}

/**
 * One large featured action at a time, with a picker row below. Advances on its own while visible, pauses on hover or
 * focus, and stops for good once the visitor picks an action. With reduced motion it never advances on its own.
 */
export function ActionPreviewSpotlight({ actions, locale, viewActionLabel, allActionsLabel }: ActionPreviewSpotlightProps) {
    const reduced = usePrefersReducedMotion()
    const ref = useRef<HTMLDivElement>(null)
    const isOnScreen = useInView(ref)
    const [activeIndex, setActiveIndex] = useState(0)
    const [isPaused, setIsPaused] = useState(false)
    // Once the visitor picks an action, the rotation stops for good so it never jumps away from their choice.
    const [hasInteracted, setHasInteracted] = useState(false)
    const pickerActions = actions.slice(0, SPOTLIGHT_PICKER_LIMIT)
    const active = pickerActions[activeIndex] ?? pickerActions[0]
    const autoplay = !reduced && isOnScreen && !isPaused && !hasInteracted && pickerActions.length > 1

    useEffect(() => {
        if (!autoplay) return
        const timer = window.setInterval(() => setActiveIndex((index) => (index + 1) % pickerActions.length), SPOTLIGHT_INTERVAL_MS)
        return () => window.clearInterval(timer)
    }, [autoplay, pickerActions.length])

    if (!active) return null

    const accent = accentOf(active)
    const accent2 = active.brandColor2?.trim() || accent

    return (
        <Reveal i={1}>
            <div
                ref={ref}
                // py-2: the section clips its overflow, so the scaled active picker, its ring and focus outlines need room at the edges.
                className="flex flex-col gap-4 py-2"
                onPointerEnter={() => setIsPaused(true)}
                onPointerLeave={() => setIsPaused(false)}
                onFocus={() => setIsPaused(true)}
                onBlur={() => setIsPaused(false)}
            >
                <div className={cn("relative isolate overflow-hidden rounded-3xl", SURFACE)}>
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={active.id}
                            initial={reduced ? false : { opacity: 0, filter: "blur(6px)" }}
                            animate={{ opacity: 1, filter: "blur(0px)" }}
                            exit={reduced ? undefined : { opacity: 0, filter: "blur(6px)" }}
                            transition={{ duration: 0.3 }}
                            className="grid min-h-[22rem] gap-8 p-8 sm:grid-cols-[auto_1fr] sm:items-center sm:p-10"
                        >
                            <div
                                aria-hidden
                                className="absolute inset-0 -z-10 opacity-80"
                                style={{
                                    background: `radial-gradient(circle at 15% 20%, color-mix(in oklab, ${accent} 40%, transparent), transparent 55%), radial-gradient(circle at 90% 90%, color-mix(in oklab, ${accent2} 25%, transparent), transparent 55%)`,
                                }}
                            />
                            <div className="flex size-28 items-center justify-center rounded-[2rem] bg-white/5 shadow-[inset_0_1px_1px_#bfbfbf1a] sm:size-36">
                                <ActionIcon svg={active.iconSvg} size={72} />
                            </div>
                            <div className="flex min-w-0 flex-col items-start gap-3">
                                <h3 className="typo-card-title text-white">{active.title}</h3>
                                {active.description && <p className="typo-body line-clamp-3 text-secondary">{active.description}</p>}
                                <Link
                                    href={actionHref(active, locale)}
                                    className={cn("mt-2 inline-flex items-center gap-1.5 rounded-full text-sm text-white transition-colors hover:text-brand", FOCUS_RING)}
                                >
                                    {viewActionLabel} <IconArrowRight size={14} />
                                </Link>
                            </div>
                        </motion.div>
                    </AnimatePresence>
                    {autoplay && (
                        <div aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-white/5">
                            <div key={active.id} className="h-full origin-left animate-[spotlight-progress_linear_forwards] bg-white/40" style={{ animationDuration: `${SPOTLIGHT_INTERVAL_MS}ms` }} />
                        </div>
                    )}
                </div>
                <div className="flex flex-wrap gap-2">
                    {pickerActions.map((action, index) => (
                        <button
                            key={action.id}
                            type="button"
                            aria-label={action.title}
                            aria-pressed={index === activeIndex}
                            onClick={() => {
                                setActiveIndex(index)
                                setHasInteracted(true)
                            }}
                            className={cn(
                                "relative isolate flex size-12 items-center justify-center overflow-hidden rounded-2xl transition-[opacity,transform] duration-(--dur-fast) hover:opacity-100",
                                SURFACE,
                                FOCUS_RING,
                                index === activeIndex ? "scale-105 opacity-100 ring-1 ring-white/20" : "opacity-50"
                            )}
                        >
                            <span aria-hidden className="absolute inset-0 -z-10" style={glow(accentOf(action), "50% 50%", 30)} />
                            <ActionIcon svg={action.iconSvg} size={24} />
                        </button>
                    ))}
                    <Link
                        href={`/${locale}/actions`}
                        aria-label={allActionsLabel}
                        className={cn("flex size-12 items-center justify-center rounded-2xl text-tertiary transition-colors hover:text-white", SURFACE, FOCUS_RING)}
                    >
                        <IconArrowUpRight size={18} />
                    </Link>
                </div>
            </div>
        </Reveal>
    )
}
