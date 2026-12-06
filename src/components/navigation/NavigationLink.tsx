"use client"

import { buttonLinkClassName } from "@/components/ui/buttonLinkClassName"
import type { NavButton } from "@/lib/navigation"
import { cn } from "@/lib/utils"
import Link from "next/link"
import type { MouseEventHandler } from "react"

interface NavigationLinkProps {
    button: NavButton
    className?: string
    onClick?: MouseEventHandler<HTMLAnchorElement>
}

export function NavigationLink({ button, className, onClick }: NavigationLinkProps) {
    return (
        <Link
            href={button.href}
            target={button.newTab ? "_blank" : undefined}
            rel={button.newTab ? "noreferrer" : undefined}
            onClick={onClick}
            className={buttonLinkClassName(button.variant === "filled" ? "white" : button.variant, cn("group/navbutton h-9! w-full! justify-center px-2! lg:w-auto!", className))}
        >
            {/* Only the content scales (hover 0.95, press 0.9); the button surface stays put. gap-2 matches Pictor's button gap. */}
            <span className="flex items-center gap-2 transition-transform duration-(--dur-fast) ease-out group-hover/navbutton:scale-95 group-active/navbutton:scale-90 motion-reduce:transition-none motion-reduce:scale-none!">
                {button.icon}
                {/* Between lg and xl only the icon is visible; keep the title available to screen readers. */}
                <span className="lg:sr-only xl:not-sr-only">{button.title}</span>
            </span>
        </Link>
    )
}
