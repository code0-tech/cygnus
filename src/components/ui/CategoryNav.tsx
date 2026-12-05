"use client"

import { cn } from "@/lib/utils"

interface CategoryNavOption<T extends string> {
    value: T
    label: string
}

interface CategoryNavProps<T extends string> {
    label: string
    options: CategoryNavOption<T>[]
    selected: T
    onSelect: (value: T) => void
    className?: string
}

const SELECTED_SURFACE = "bg-light shadow-[inset_0_1px_1px_#bfbfbf1a] text-white"

/** Horizontally scrollable pill navigation used to filter listings by category (jobs, blog). */
export function CategoryNav<T extends string>({ label, options, selected, onSelect, className }: CategoryNavProps<T>) {
    return (
        <nav aria-label={label} className={cn("-mx-4 flex gap-1 overflow-x-auto px-4 scrollbar-none md:mx-0 md:px-0", className)}>
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected === option.value}
                    onClick={() => onSelect(option.value)}
                    className={cn(
                        "shrink-0 rounded-full px-4 py-2 text-sm whitespace-nowrap capitalize transition-colors",
                        selected === option.value ? SELECTED_SURFACE : "text-tertiary hover:bg-white/5 hover:text-white"
                    )}
                >
                    {option.label}
                </button>
            ))}
        </nav>
    )
}
