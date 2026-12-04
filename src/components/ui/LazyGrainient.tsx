"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { DEFAULT_GRAINIENT_PALETTE, getGrainientPlaceholderBackground, type GrainientPalette } from "./grainientPalette"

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
export function LazyGrainient(props: Partial<GrainientPalette>) {
    const ready = useAfterFirstRender()
    const palette = {
        color1: props.color1 ?? DEFAULT_GRAINIENT_PALETTE.color1,
        color2: props.color2 ?? DEFAULT_GRAINIENT_PALETTE.color2,
        color3: props.color3 ?? DEFAULT_GRAINIENT_PALETTE.color3,
        backgroundColor: props.backgroundColor ?? DEFAULT_GRAINIENT_PALETTE.backgroundColor,
    }

    return (
        <>
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
                style={{ background: getGrainientPlaceholderBackground(palette) }}
            />
            {ready && <WebGLGrainient {...palette} />}
        </>
    )
}
