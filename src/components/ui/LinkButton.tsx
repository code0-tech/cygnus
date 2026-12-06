"use client"

import * as React from "react"
import { IconArrowUpRight } from "@tabler/icons-react"
import { getLocaleFromPath, localizeHref, type AppLocale } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import Link, { LinkProps } from "next/link"
import { usePathname } from "next/navigation"
import { useWebHaptics } from "web-haptics/react"

interface LinkButtonProps extends Omit<LinkProps, "href" | "locale">, Pick<React.AnchorHTMLAttributes<HTMLAnchorElement>, "target" | "rel"> {
    href: string
    children: React.ReactNode
    showArrow?: boolean
    className?: string
    locale?: AppLocale
}

const linkButtonClassName =
    "group/link relative w-max h-auto min-w-0 px-0 py-0 text-sm inline-flex items-center justify-center gap-1 tracking-normal" +
    " rounded-none cursor-pointer text-tertiary hover:text-brand transition-colors disabled:opacity-50" +
    " after:pointer-events-none after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-current after:transition-[width] after:duration-(--dur-fast) after:ease-out-expo hover:after:w-full" +
    " focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:pointer-events-none"

export function LinkButton({ className, children, href, showArrow = true, locale, ...props }: LinkButtonProps) {
    const { trigger } = useWebHaptics()

    const pathname = usePathname()
    const localizedHref = localizeHref(href ?? "", locale ?? getLocaleFromPath(pathname))

    return (
        <Link href={localizedHref} onClick={() => trigger("medium")} className={cn(linkButtonClassName, className)} {...props}>
            <span className="flex items-center gap-1 min-w-0 truncate">{children}</span>
            {showArrow && <IconArrowUpRight size={16} className="shrink-0 group-hover/link:text-brand" />}
        </Link>
    )
}
