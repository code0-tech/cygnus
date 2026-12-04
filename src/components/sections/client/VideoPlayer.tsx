"use client"

import { Alert } from "@code0-tech/pictor"
import dynamic from "next/dynamic"
import { useState } from "react"

// react-player is loaded in its own chunk after hydration instead of with the page; the poster (or the section's
// background) shows meanwhile.
const ReactPlayer = dynamic(() => import("react-player"), { ssr: false, loading: () => null })

interface VideoPlayerProps {
    autoPlay?: boolean
    controls?: boolean
    loop?: boolean
    muted?: boolean
    playsInline?: boolean
    posterUrl?: string
    source: string
}

export function VideoPlayer({ autoPlay = false, controls = true, loop = false, muted = false, playsInline = true, posterUrl, source }: VideoPlayerProps) {
    const [hasError, setHasError] = useState(false)
    const [isReady, setIsReady] = useState(false)

    if (hasError) {
        return (
            <div className="relative z-10 flex h-full items-center justify-center px-6">
                <Alert color="error">Video could not be loaded.</Alert>
            </div>
        )
    }

    return (
        <>
            {posterUrl && !isReady && (
                // Placeholder while the player chunk loads; removed once the media is ready so it never shows
                // around a video with a different aspect ratio.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={posterUrl} alt="" aria-hidden="true" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            )}
            <ReactPlayer
                className="relative z-10"
                src={source}
                controls={controls}
                playing={autoPlay}
                muted={muted}
                loop={loop}
                playsInline={playsInline}
                light={!autoPlay && posterUrl ? posterUrl : false}
                poster={posterUrl || undefined}
                previewAriaLabel="Play video"
                onReady={() => setIsReady(true)}
                onError={() => setHasError(true)}
                width="100%"
                height="100%"
                style={{ width: "100%", height: "100%" }}
            />
        </>
    )
}
