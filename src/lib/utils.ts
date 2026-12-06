import clsx, { type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { dur, ease } from "./motion"

export const cn = (...classes: ClassValue[]) => twMerge(clsx(classes))

export type AnimationPreset = "none" | "fade-up" | "fade-in" | "slide-left" | "slide-right" | "zoom-in"

type AnimationConfig = {
    initial: Record<string, number>
    whileInView: Record<string, number>
    transition: { duration: number; ease: typeof ease }
}

export const ANIMATION_PRESETS: Record<Exclude<AnimationPreset, "none">, AnimationConfig> = {
    "fade-up": {
        initial: { opacity: 0, y: 32 },
        whileInView: { opacity: 1, y: 0 },
        transition: { duration: dur.base, ease },
    },
    "fade-in": {
        initial: { opacity: 0 },
        whileInView: { opacity: 1 },
        transition: { duration: dur.base, ease },
    },
    "slide-left": {
        initial: { opacity: 0, x: 36 },
        whileInView: { opacity: 1, x: 0 },
        transition: { duration: dur.base, ease },
    },
    "slide-right": {
        initial: { opacity: 0, x: -36 },
        whileInView: { opacity: 1, x: 0 },
        transition: { duration: dur.base, ease },
    },
    "zoom-in": {
        initial: { opacity: 0, scale: 0.96 },
        whileInView: { opacity: 1, scale: 1 },
        transition: { duration: dur.base, ease },
    },
}
