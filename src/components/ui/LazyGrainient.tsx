"use client"

import { ease } from "@/lib/motion"
import { m as motion } from "motion/react"
import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { DEFAULT_GRAINIENT_PALETTE, getGrainientPlaceholderBackground, type GrainientPalette } from "./grainientPalette"
import { INSTANT_TRANSITION, usePrefersReducedMotion } from "@/components/animations/reducedMotion"

// ogl and the shader live in their own chunk, requested only once WebGLGrainient is rendered (see below).
const WebGLGrainient = dynamic(() => import("./Granient"), { ssr: false })

/** Calls back once the browser is idle after the first render, so the WebGL chunk does not compete with the LCP. */
function useAfterFirstRender() {
    const [ready, setReady] = useState(false)

    useEffect(() => {
        if (typeof window.requestIdleCallback === "function") {
            const id = window.requestIdleCallback(() => setReady(true), { timeout: 2000 })
            return () => window.cancelIdleCallback(id)
        }

        // Safari has no requestIdleCallback: wait briefly so the first paint goes first.
        const id = window.setTimeout(() => setReady(true), 200)
        return () => window.clearTimeout(id)
    }, [])

    return ready
}

/**
 * The hero's animated WebGL gradient, loaded after the first render. Until then (and if WebGL is unavailable) a CSS
 * gradient in the same colors fills the area, so the hero never shows an empty surface.
 */
interface LazyGrainientProps extends Partial<GrainientPalette> {
    /**
     * Delay in seconds after which the gradient (placeholder and WebGL) fades and settles in, so the hero content shows
     * first. Without it the gradient is visible immediately.
     */
    introDelay?: number
}

// Slower than the content reveals on purpose: the background settles in behind the already visible hero.
const INTRO_DURATION = 1.2

export function LazyGrainient({ introDelay, ...props }: LazyGrainientProps) {
    const ready = useAfterFirstRender()
    const reduced = usePrefersReducedMotion()
    const palette = {
        color1: props.color1 ?? DEFAULT_GRAINIENT_PALETTE.color1,
        color2: props.color2 ?? DEFAULT_GRAINIENT_PALETTE.color2,
        color3: props.color3 ?? DEFAULT_GRAINIENT_PALETTE.color3,
        backgroundColor: props.backgroundColor ?? DEFAULT_GRAINIENT_PALETTE.backgroundColor,
    }

    const layers = (
        <>
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
                style={{ background: getGrainientPlaceholderBackground(palette) }}
            />
            {ready && <WebGLGrainient {...palette} />}
        </>
    )

    if (introDelay === undefined) return layers

    // Only opacity and scale animate (compositor only); the card around it clips the 4% overscale.
    return (
        <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 rounded-[inherit]"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={reduced ? INSTANT_TRANSITION : { duration: INTRO_DURATION, ease, delay: introDelay }}
        >
            {layers}
        </motion.div>
    )
}
