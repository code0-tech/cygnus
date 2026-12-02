import { cn } from "@/lib/utils"

type MaskSide = "top" | "right" | "bottom" | "left"

const IMAGE_MASK_CLASSES: Record<MaskSide, string> = {
    top: "inset-x-0 top-0 h-1/3 bg-linear-to-b from-primary to-transparent",
    right: "inset-y-0 right-0 w-1/3 bg-linear-to-l from-primary to-transparent",
    bottom: "inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-primary to-transparent",
    left: "inset-y-0 left-0 w-1/3 bg-linear-to-r from-primary to-transparent",
}

/**
 * Gradient overlays that fade media edges into the page background.
 * Pass `className="from-light"` when the media sits on a card surface instead of the page.
 */
export function ImageMasks({ sides, className }: { sides?: MaskSide[] | null; className?: string }) {
    return sides?.map((side) => <div key={side} aria-hidden="true" className={cn("pointer-events-none absolute z-10", IMAGE_MASK_CLASSES[side], className)} />)
}
