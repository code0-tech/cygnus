"use client"

import { buttonLinkClassName, type ButtonVariant } from "@/components/ui/buttonLinkClassName"
import { cn } from "@/lib/utils"
import Link from "next/link"
import type { ReactNode } from "react"
import { useWebHaptics } from "web-haptics/react"

export type { ButtonVariant }

interface HapticButtonLinkProps {
    href: string
    children: ReactNode
    variant?: ButtonVariant | null
    className?: string
    // Renders a plain anchor for route handlers (e.g. a login start that sets cookies and redirects
    // off-site), which client-side navigation and prefetching must not request.
    reloadDocument?: boolean
}

export function HapticButtonLink({ href, children, variant = "normal", className, reloadDocument = false }: HapticButtonLinkProps) {
    const { trigger } = useWebHaptics()
    const linkClassName = buttonLinkClassName(variant, cn("w-full! sm:w-auto! text-base! z-10", className))
    const handleClick = () => trigger("heavy")

    return reloadDocument ? (
        <a href={href} className={linkClassName} onClick={handleClick}>
            {children}
        </a>
    ) : (
        <Link href={href} className={linkClassName} onClick={handleClick}>
            {children}
        </Link>
    )
}
