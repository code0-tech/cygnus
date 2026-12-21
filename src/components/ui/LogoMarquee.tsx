"use client"

import { getLogoDisplayHeight } from "@/lib/logoSize"
import { getMediaUrl } from "@/lib/media"
import { cn } from "@/lib/utils"
import type { Media } from "@code0-tech/cygnus-cms/types"
import Image from "next/image"
import { useInView } from "motion/react"
import { useEffect, useRef, useState } from "react"

interface LogoMarqueeProps {
    items: Array<{
        id: string
        logo: number | Media
    }>
}

/** Below this many logos one set is repeated so the band never shows a gap. */
const MIN_LOGOS = 6

/**
 * Endless logo band. Two identical copies of the set scroll left with node-marquee-left (0 → -50%); after one cycle
 * the second copy sits exactly where the first started, so the loop has no visible jump. Each copy carries its gap as
 * trailing padding (pr-16), because a gap only *between* the copies would make -50% land half a gap off.
 *
 * Hover (or keyboard focus inside) pauses the band. With reduced motion it stands still and shows each logo once,
 * centered.
 */
export function LogoMarquee({ items }: LogoMarqueeProps) {
    const baseRepeats = items.length > 0 && items.length < MIN_LOGOS ? Math.ceil(MIN_LOGOS / items.length) : 1
    const [repeats, setRepeats] = useState(baseRepeats)
    const setRef = useRef<HTMLDivElement>(null)
    const bandRef = useRef<HTMLDivElement>(null)
    // Pauses the CSS loop while the band is off screen (hidden tabs are not rendered by the browser anyway).
    const isOnScreen = useInView(bandRef)

    // A single copy must be at least as wide as the viewport (so the track is at least 2× the viewport); otherwise
    // the end of the second copy would scroll into view before the loop restarts.
    useEffect(() => {
        const set = setRef.current
        if (!set || items.length === 0) return

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")

        const update = () => {
            // Standing still, the repeats are hidden and the copy wraps: there is nothing to measure.
            if (reducedMotion.matches) return

            // Width of one round of logos, measured between the first logo of two consecutive rounds (or the whole
            // copy when there is only one round). Independent of the current repeat count, so this settles at once.
            const logos = set.children
            const sequenceWidth =
                logos.length > items.length ? (logos[items.length] as HTMLElement).offsetLeft - (logos[0] as HTMLElement).offsetLeft : set.scrollWidth
            if (sequenceWidth <= 0) return

            const needed = Math.max(baseRepeats, Math.ceil(window.innerWidth / sequenceWidth))
            setRepeats((current) => (current === needed ? current : needed))
        }

        update()
        // The copy changes size when logos finish loading; the window when the viewport changes.
        const resizeObserver = new ResizeObserver(update)
        resizeObserver.observe(set)
        window.addEventListener("resize", update)
        reducedMotion.addEventListener("change", update)
        return () => {
            resizeObserver.disconnect()
            window.removeEventListener("resize", update)
            reducedMotion.removeEventListener("change", update)
        }
    }, [baseRepeats, items.length])

    if (items.length === 0) return null

    const sequence = Array.from({ length: repeats }, (_, round) => items.map((item) => ({ ...item, round }))).flat()

    return (
        <div
            ref={bandRef}
            data-offscreen={!isOnScreen}
            className="group/marquee relative w-full overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)] motion-reduce:[mask-image:none]"
        >
            <div className="flex w-max animate-[node-marquee-left_40s_linear_infinite] group-data-[offscreen=true]/marquee:[animation-play-state:paused] group-hover/marquee:[animation-play-state:paused] group-focus-within/marquee:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none motion-reduce:justify-center">
                {[0, 1].map((copy) => (
                    <div
                        key={copy}
                        ref={copy === 0 ? setRef : undefined}
                        aria-hidden={copy === 1 ? true : undefined}
                        className={cn(
                            "flex shrink-0 items-center gap-16 pr-16",
                            "motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-6 motion-reduce:pr-0",
                            // `!`: an unlayered `.flex` from a third-party stylesheet would otherwise beat this layered utility.
                            copy === 1 && "motion-reduce:hidden!"
                        )}
                    >
                        {sequence.map((item, index) => {
                            // Only the very first set is real content; repeats and the second copy are decoration.
                            const decorative = copy === 1 || item.round > 0
                            return (
                                <MarqueeLogo
                                    key={`${copy}-${item.round}-${item.id}-${index}`}
                                    logo={item.logo}
                                    decorative={decorative}
                                    className={item.round > 0 ? "motion-reduce:hidden!" : undefined}
                                />
                            )
                        })}
                    </div>
                ))}
            </div>
        </div>
    )
}

function MarqueeLogo({ logo: logoValue, decorative, className }: { logo: number | Media; decorative: boolean; className?: string }) {
    if (typeof logoValue !== "object") return null

    const logo = logoValue as Media & { href?: string | null }
    const src = getMediaUrl(logo.url)
    if (!src) return null

    // Every logo gets about the same visual area instead of the same height (see getLogoDisplayHeight), with its own
    // width. brightness-0 + invert renders every logo as white monochrome: plain grayscale would leave dark logos
    // (e.g. Notion's black mark) invisible on the dark background.
    const displayHeight = getLogoDisplayHeight(logo.width, logo.height)
    const displayWidth = logo.width && logo.height ? Math.round((displayHeight * logo.width) / logo.height) : displayHeight * 4
    const image = (
        <Image
            src={src}
            alt={decorative ? "" : logo.alt}
            width={displayWidth}
            height={displayHeight}
            unoptimized
            style={{ height: displayHeight }}
            className="w-auto max-w-none brightness-0 invert"
        />
    )
    const itemClassName = cn("block shrink-0 opacity-60 transition-opacity duration-(--dur-fast) ease-out-expo hover:opacity-100", className)

    if (logo.href) {
        return (
            <a href={logo.href} className={itemClassName} tabIndex={decorative ? -1 : undefined} aria-hidden={decorative || undefined}>
                {image}
            </a>
        )
    }

    return (
        <span className={itemClassName} aria-hidden={decorative || undefined}>
            {image}
        </span>
    )
}
