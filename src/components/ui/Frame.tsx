import { cn } from "@/lib/utils"
import type { HTMLAttributes } from "react"

/** The light surface with an inner top highlight that frames media, tables and cards in sections. */
export const FRAME_CLASSNAME = "rounded-3xl bg-light shadow-[inset_0_1px_1px_#bfbfbf1a]"

/**
 * Pictor's secondary card surface as plain classes, for server components where the Pictor Card
 * (built with the React compiler runtime) cannot render.
 */
export const PICTOR_SECONDARY_SURFACE = "bg-[#191825] shadow-[inset_0_1px_1px_#bfbfbf1a]"

export function Frame({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
    return <div className={cn(FRAME_CLASSNAME, className)} {...props} />
}
