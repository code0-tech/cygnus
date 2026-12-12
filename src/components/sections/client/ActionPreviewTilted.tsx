"use client"

import { ActionIcon } from "@/components/actions/ActionIcon"
import { Reveal } from "@/components/animations/Reveal"
import { accentOf, actionHref, FOCUS_RING, glow, SURFACE, type ActionPreviewDisplayProps } from "@/components/sections/client/actionPreviewShared"
import { cn } from "@/lib/utils"
import Link from "next/link"

const COLUMNS = 4
const MIN_TILES = 16

/**
 * Static grid of action tiles laid back in 3D perspective. Tiles lift towards the viewer on hover or focus.
 * Actions repeat until the grid is full; the repeats are decoration and hidden from assistive technology.
 */
export function ActionPreviewTilted({ actions, locale }: ActionPreviewDisplayProps) {
    const tiles = Array.from({ length: Math.max(MIN_TILES, actions.length) }, (_, index) => actions[index % actions.length])

    return (
        <Reveal i={1}>
            <div className="relative h-[24rem] overflow-hidden [perspective:1400px] [mask-image:radial-gradient(ellipse_at_center,#000_45%,transparent_75%)] sm:h-[30rem] lg:h-[34rem]">
                {/* Tailwind's translate utilities use the separate `translate` property, so the transform only carries the tilt. */}
                <div
                    className="absolute top-1/2 left-1/2 grid w-[130%] -translate-x-1/2 -translate-y-1/2 gap-3 [transform-style:preserve-3d] [transform:rotateX(48deg)_rotateZ(-28deg)]"
                    style={{ gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` }}
                >
                    {tiles.map((action, index) => {
                        const decorative = index >= actions.length
                        return (
                            <Link
                                key={`${index}-${action.id}`}
                                href={actionHref(action, locale)}
                                aria-label={action.title}
                                aria-hidden={decorative || undefined}
                                tabIndex={decorative ? -1 : undefined}
                                className={cn(
                                    "group/tilt relative isolate flex aspect-square items-center justify-center overflow-hidden rounded-3xl transition-[transform,background-color] duration-(--dur-base) ease-out hover:bg-[#272532] hover:[transform:translateZ(40px)] focus-visible:[transform:translateZ(40px)]",
                                    SURFACE,
                                    FOCUS_RING
                                )}
                            >
                                <span aria-hidden className="absolute inset-0 -z-10 opacity-60 transition-opacity group-hover/tilt:opacity-100" style={glow(accentOf(action), "50% 50%", 32)} />
                                <span className="scale-75 sm:scale-100">
                                    <ActionIcon svg={action.iconSvg} size={48} />
                                </span>
                            </Link>
                        )
                    })}
                </div>
            </div>
        </Reveal>
    )
}
