"use client"

import { cn } from "@/lib/utils"
import { Card } from "@code0-tech/pictor"
import type { ComponentProps, ReactNode } from "react"

/**
 * Pictor's Card behind a client boundary, so server components can render it with server-rendered children
 * (Pictor is built with the React compiler runtime and cannot render on the server itself).
 *
 * Defaults to the secondary color. Pictor's .card sets a 12px font and tight letter spacing; this resets both to the
 * page defaults so text without an explicit size keeps its usual look.
 *
 * Pictor's CSS is not in a Tailwind layer, so it wins over plain utilities on the card itself: layout utilities that
 * Pictor also sets (display, padding, radius) need the important modifier, e.g. `p-3!`, `grid!`, `rounded-3xl!`.
 */
export function PictorCard({ color = "secondary", className, ...props }: ComponentProps<typeof Card>) {
    return <Card color={color} className={cn("text-base! tracking-normal!", className)} {...props} />
}

/** A PictorCard when `card` is set, otherwise a plain div — for media whose frame can be switched off in the CMS. */
export function OptionalPictorCard({ card, className, children }: { card: boolean; className?: string; children: ReactNode }) {
    return card ? <PictorCard className={className}>{children}</PictorCard> : <div className={className}>{children}</div>
}
