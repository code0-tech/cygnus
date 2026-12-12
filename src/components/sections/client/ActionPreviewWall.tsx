"use client"

import { ActionIcon } from "@/components/actions/ActionIcon"
import { Reveal } from "@/components/animations/Reveal"
import { distributeIntoColumns } from "@/lib/actionPreview"
import type { AppLocale } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { IconArrowUpRight } from "@tabler/icons-react"
import { useInView } from "motion/react"
import Link from "next/link"
import { useRef, type CSSProperties } from "react"

export interface ActionPreviewTileData {
    id: number
    slug: string
    title: string
    description?: string | null
    /** Server-rendered icon markup, see `getActionIconSvg`. */
    iconSvg?: string
    brandColor?: string
    brandColor2?: string
}

interface ActionPreviewWallProps {
    actions: ActionPreviewTileData[]
    locale: AppLocale
}

const COLUMN_COUNT = 3
/** One copy of a column must be taller than the wall, otherwise its end would scroll into view before the loop restarts. */
const MIN_TILES_PER_COLUMN = 4
/** Each column runs at its own speed, the middle one downwards, so the wall never moves as one block. */
const COLUMN_MOTION = [
    { duration: 46, reverse: false, delay: 0 },
    { duration: 38, reverse: true, delay: -12 },
    { duration: 52, reverse: false, delay: -26 },
] as const

/**
 * Wall of action tiles in three endless vertical columns. Each column holds two identical copies and scrolls with
 * role-marquee-up (0 → -50%); after one cycle the second copy sits where the first started, so the loop has no jump.
 * Each copy carries its gap as trailing padding (pb-3), because a gap only between the copies would land half a gap off.
 *
 * Hover or keyboard focus pauses the wall, and it stands still while off screen. With reduced motion only the first
 * copy is shown and nothing moves.
 */
export function ActionPreviewWall({ actions, locale }: ActionPreviewWallProps) {
    const wallRef = useRef<HTMLDivElement>(null)
    const isOnScreen = useInView(wallRef)
    const columns = distributeIntoColumns(actions, COLUMN_COUNT, MIN_TILES_PER_COLUMN)
    // A tile is real content only the first time it appears; repeats that fill short columns are decoration.
    const seenIds = new Set<number>()
    const firstAppearance = columns.map((column) =>
        column.map((action) => {
            if (seenIds.has(action.id)) return false
            seenIds.add(action.id)
            return true
        })
    )

    return (
        <Reveal i={1}>
            <div
                ref={wallRef}
                data-offscreen={!isOnScreen}
                className="group/wall relative grid h-[26rem] grid-cols-3 gap-3 overflow-hidden [mask-image:linear-gradient(180deg,transparent,#000_14%,#000_86%,transparent)] sm:h-[32rem] lg:h-[36rem]"
            >
                {columns.map((column, columnIndex) => {
                    const motion = COLUMN_MOTION[columnIndex % COLUMN_MOTION.length]
                    const trackStyle: CSSProperties = {
                        animationDuration: `${motion.duration}s`,
                        animationDelay: `${motion.delay}s`,
                        animationDirection: motion.reverse ? "reverse" : "normal",
                    }

                    return (
                        <div
                            key={columnIndex}
                            style={trackStyle}
                            className="flex h-max flex-col animate-[role-marquee-up_40s_linear_infinite] group-focus-within/wall:[animation-play-state:paused] group-hover/wall:[animation-play-state:paused] group-data-[offscreen=true]/wall:[animation-play-state:paused] motion-reduce:animate-none"
                        >
                            {[0, 1].map((copy) => (
                                <div
                                    key={copy}
                                    aria-hidden={copy === 1 || undefined}
                                    inert={copy === 1 || undefined}
                                    className={cn("flex flex-col gap-3 pb-3", copy === 1 && "motion-reduce:hidden!")}
                                >
                                    {column.map((action, rowIndex) => (
                                        <ActionPreviewTile
                                            key={`${copy}-${rowIndex}-${action.id}`}
                                            action={action}
                                            locale={locale}
                                            decorative={copy === 1 || !firstAppearance[columnIndex][rowIndex]}
                                        />
                                    ))}
                                </div>
                            ))}
                        </div>
                    )
                })}
            </div>
        </Reveal>
    )
}

function ActionPreviewTile({ action, locale, decorative }: { action: ActionPreviewTileData; locale: AppLocale; decorative: boolean }) {
    return (
        // Logo only: the name is the accessible label, so screen readers and the tooltip still get it.
        <Link
            href={`/${locale}/actions/${action.slug}`}
            aria-label={action.title}
            title={action.title}
            aria-hidden={decorative || undefined}
            tabIndex={decorative ? -1 : undefined}
            className="group/tile relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl bg-light p-3 shadow-[inset_0_1px_1px_#bfbfbf1a] transition-colors duration-(--dur-fast) hover:bg-[#272532] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60 sm:p-4"
        >
            <IconArrowUpRight
                size={16}
                className="absolute top-3 right-3 text-white opacity-0 transition-opacity duration-(--dur-fast) group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100"
            />
            <div className="flex scale-75 items-center justify-center transition-transform duration-(--dur-fast) group-hover/tile:scale-[0.8] sm:scale-100 sm:group-hover/tile:scale-105">
                <ActionIcon svg={action.iconSvg} size={88} />
            </div>
        </Link>
    )
}
