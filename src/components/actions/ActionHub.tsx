"use client"

import { ActionIcon } from "@/components/actions/ActionIcon"
import { useReducedMotion } from "motion/react"
import Image from "next/image"
import { useId, type CSSProperties } from "react"

interface ActionHubProps {
    /** Server-rendered icon markup of the page's action, see `getActionIconSvg`. */
    iconSvg?: string
    color1: string
    color2: string
    /** Icons of other actions shown around Code0; up to five are used, missing ones become empty glass tiles. */
    satelliteIconSvgs: string[]
}

const SIZE = 352
const RADIUS = 140
const CODE0_SIZE = 96
const ACTION_SIZE = 76
const SATELLITE_SIZE = 52
// Other actions sit around Code0; the action of the page is placed bottom right.
const SATELLITE_ANGLES = [-150, -90, -30, 150, 90]
// 0 is sharp; higher values are "further away" and lose sharpness and opacity.
const SATELLITE_DEPTHS = [2, 0, 1, 3, 1]
const ACTION_ANGLE = 30

const mix = (color: string, percent: number) => `color-mix(in oklab, ${color} ${percent}%, transparent)`
const polar = (angle: number) => ({ x: Math.cos((angle * Math.PI) / 180) * RADIUS, y: Math.sin((angle * Math.PI) / 180) * RADIUS })

/**
 * Code0 as the hub of the action catalog: other actions float around it as glass tiles with depth of field,
 * the action of the page is tinted in its brand colors and connected to Code0 by a light line.
 */
export function ActionHub({ iconSvg, color1, color2, satelliteIconSvgs }: ActionHubProps) {
    const gradientId = useId()
    const reduceMotion = useReducedMotion()
    const half = SIZE / 2
    const action = polar(ACTION_ANGLE)
    const connection = `M0 0 L${action.x} ${action.y}`
    // Slots without another action stay as empty glass tiles so the hub keeps its shape.
    const satellites = SATELLITE_ANGLES.map((angle, index) => ({
        iconSvg: satelliteIconSvgs[index],
        depth: SATELLITE_DEPTHS[index],
        ...polar(angle),
    }))

    return (
        <div aria-hidden="true" className="relative flex items-center justify-center" style={{ width: SIZE, height: SIZE }}>
            <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`${-half} ${-half} ${SIZE} ${SIZE}`}>
                <defs>
                    <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={action.x} y2={action.y}>
                        <stop offset="0%" stopColor={color1} />
                        <stop offset="100%" stopColor={color2} />
                    </linearGradient>
                </defs>
                <path d={connection} stroke={`url(#${gradientId})`} strokeWidth="8" strokeLinecap="round" className="opacity-25 blur-[3px]" />
                <path d={connection} stroke={`url(#${gradientId})`} strokeWidth="2" strokeLinecap="round" />
                {!reduceMotion && (
                    <circle r="4" fill="white" style={{ filter: `drop-shadow(0 0 6px ${color1})` }}>
                        <animateMotion dur="1.8s" repeatCount="indefinite" path={connection} />
                    </circle>
                )}
            </svg>

            {satellites.map((satellite) => {
                const depthStyle: CSSProperties = { filter: `blur(${satellite.depth * 1.5}px)`, opacity: 1 - satellite.depth * 0.22 }
                return (
                    <div key={`${satellite.x}-${satellite.y}`} className="absolute" style={{ transform: `translate(${satellite.x}px, ${satellite.y}px)` }}>
                        <div
                            className="flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/60 shadow-[inset_0_1px_1px_#bfbfbf1a] backdrop-blur-md"
                            style={{ width: SATELLITE_SIZE, height: SATELLITE_SIZE, ...depthStyle }}
                        >
                            <ActionIcon svg={satellite.iconSvg} size={SATELLITE_SIZE * 0.45} />
                        </div>
                    </div>
                )
            })}

            <div className="absolute" style={{ transform: `translate(${action.x}px, ${action.y}px)` }}>
                <div
                    className="flex items-center justify-center rounded-2xl border text-white"
                    style={{
                        width: ACTION_SIZE,
                        height: ACTION_SIZE,
                        background: `linear-gradient(${mix(color1, 28)}, ${mix(color2, 18)}), #13102d`,
                        borderColor: mix(color1, 45),
                        boxShadow: `0 0 0 4px ${mix(color1, 25)}, 0 0 40px ${mix(color1, 35)}`,
                    }}
                >
                    <ActionIcon svg={iconSvg} size={ACTION_SIZE * 0.5} />
                </div>
            </div>

            <div
                className="relative flex items-center justify-center rounded-3xl border border-white/25 bg-white shadow-[0_0_0_4px_rgba(255,255,255,0.045),0_12px_32px_rgba(0,0,0,0.18)]"
                style={{ width: CODE0_SIZE, height: CODE0_SIZE, padding: CODE0_SIZE * 0.18 }}
            >
                <Image src="/code0_logo_white.svg" alt="" width={80} height={80} className="size-full object-contain invert" />
            </div>
        </div>
    )
}
