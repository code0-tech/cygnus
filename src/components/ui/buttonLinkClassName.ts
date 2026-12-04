import "@code0-tech/pictor/dist/assets/Button.style.css"
import { cn } from "@/lib/utils"

/*
 * Kept out of HapticButtonLink ("use client") so server components can call it too: functions exported from a client
 * module become client references on the server and cannot be invoked there.
 */

/**
 * Pictor button variants plus two own ones: "white", the solid white primary call to action used across sections, and
 * "brand", a brand-colored text secondary action next to it that gets a tinted background on hover.
 */
export type ButtonVariant = "none" | "normal" | "outlined" | "filled" | "white" | "brand"

const WHITE_BUTTON_CLASSNAME = "bg-white/80! text-primary! hover:bg-white!"
// Text only at rest; the brand tint fades in on hover. shadow-none drops Pictor's filled-button inset highlight.
const BRAND_BUTTON_CLASSNAME = "bg-transparent! shadow-none! text-brand! transition-colors! hover:bg-brand/10!"

export function buttonLinkClassName(variant: ButtonVariant | null | undefined = "normal", className?: string) {
    const isWhite = variant === "white"
    const isBrand = variant === "brand"
    const pictorVariant = isWhite || isBrand ? "filled" : (variant ?? "normal")

    return cn(
        `button button--secondary button--${pictorVariant} button--xs`,
        "focus-visible:outline-2! focus-visible:outline-offset-2! focus-visible:outline-white/60!",
        isWhite && WHITE_BUTTON_CLASSNAME,
        isBrand && BRAND_BUTTON_CLASSNAME,
        className
    )
}
