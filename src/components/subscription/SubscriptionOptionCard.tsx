import { cn } from "@/lib/utils"
import { Card } from "@code0-tech/pictor"
import { IconCheck } from "@tabler/icons-react"
import type { CSSProperties, ReactNode } from "react"

export type SubscriptionOptionAccent = "aqua" | "yellow" | "pink" | "blue" | "brand" | "lime" | "magenta" | "neutral"

// Options of one configurator step share this container; the active card is highlighted inside it.
// Pictor's .card sets display: block, so the grid needs !important to apply.
export function SubscriptionOptionGroup({ children }: { children: ReactNode }) {
    return (
        <Card color="secondary" className="grid! gap-1 p-1.5!">
            {children}
        </Card>
    )
}

/**
 * Surface of a selectable option inside a SubscriptionOptionGroup. Hover uses Pictor's clickable card color.
 * The selected option is tinted with the step accent and has Pictor's inner top highlight instead of a border.
 */
export function optionSurfaceClassName(active: boolean) {
    return cn("rounded-xl transition-[background-color,box-shadow] duration-200", !active && "hover:bg-[#23212e]")
}

export function optionSurfaceStyle(active: boolean, accentColor: string): CSSProperties | undefined {
    if (!active) return undefined

    return {
        background: mixAccent(accentColor, 8),
        boxShadow: "inset 0 1px 1px #bfbfbf1a",
    }
}

export function OptionCheck({ active, accentColor }: { active: boolean; accentColor: string }) {
    return (
        <span
            aria-hidden="true"
            style={active ? { background: accentColor, borderColor: accentColor } : undefined}
            className={cn("pointer-events-none relative mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-primary transition-colors duration-200", !active && "border-white/25")}
        >
            {active && <IconCheck size={14} stroke={3} />}
        </span>
    )
}

export const mixAccent = (color: string, percent: number) => `color-mix(in oklab, ${color} ${percent}%, transparent)`

export interface SubscriptionOptionPrice {
    amount: string
    suffix: string
    // A difference to the current selection rather than the price of the selection itself.
    relative?: boolean
}

interface SubscriptionOptionCardProps {
    title: string
    description: string
    active: boolean
    onClick?: () => void
    disabled?: boolean
    accent?: SubscriptionOptionAccent
    badge?: string
    price?: SubscriptionOptionPrice
    children?: ReactNode
}

export function SubscriptionOptionCard({ title, description, active, onClick, disabled = false, accent = "aqua", badge, price, children }: SubscriptionOptionCardProps) {
    const accentColor = `var(--bg-${accent})`

    return (
        <button
            type="button"
            aria-pressed={active}
            onClick={onClick}
            disabled={disabled}
            style={optionSurfaceStyle(active, accentColor)}
            className={cn(
                optionSurfaceClassName(active),
                "flex w-full items-start gap-4 px-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60 sm:px-5",
                disabled ? "cursor-not-allowed opacity-45 hover:bg-transparent" : "cursor-pointer"
            )}
        >
            <OptionCheck active={active} accentColor={accentColor} />
            <div className="min-w-0 flex-1">
                <p className="typo-small-card-title text-white">{title}</p>
                <p className="typo-body mt-1 text-secondary">{description}</p>
                {children}
                {price && (
                    <p className="mt-2 flex items-baseline gap-1.5 whitespace-nowrap">
                        <span className={cn("text-xl font-semibold tabular-nums", active ? "text-white" : "text-secondary")}>{price.amount}</span>
                        <span className="text-sm text-tertiary">{price.suffix}</span>
                    </p>
                )}
            </div>
            {badge && (
                <span style={{ background: mixAccent(accentColor, 15), color: accentColor }} className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs">
                    {badge}
                </span>
            )}
        </button>
    )
}
