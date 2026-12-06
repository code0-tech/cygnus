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
    " focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:pointer-events-none"

// Underline drawn as a 1px background on the label only (not the arrow), growing from the left on hover.
const linkLabelClassName =
    "flex items-center gap-1 min-w-0 truncate bg-[linear-gradient(currentColor,currentColor)] bg-no-repeat bg-left-bottom bg-[length:0%_1px]" +
    " transition-[background-size] duration-250 ease-out group-hover/link:bg-[length:100%_1px] motion-reduce:transition-none"

// The arrow nudges up and to the right, toward where it points.
const linkArrowClassName =
    "inline-flex shrink-0 transition-transform duration-(--dur-fast) ease-out group-hover/link:translate-x-[1.5px] group-hover/link:-translate-y-[1.5px]" +
    " motion-reduce:transition-none motion-reduce:translate-none!"

export function LinkButton({ className, children, href, showArrow = true, locale, ...props }: LinkButtonProps) {
    const { trigger } = useWebHaptics()

    const pathname = usePathname()
    const localizedHref = localizeHref(href ?? "", locale ?? getLocaleFromPath(pathname))

    return (
        <Link href={localizedHref} onClick={() => trigger("medium")} className={cn(linkButtonClassName, className)} {...props}>
            <span className={linkLabelClassName}>{children}</span>
            {showArrow && (
                <span aria-hidden="true" className={linkArrowClassName}>
                    <IconArrowUpRight size={16} />
                </span>
            )}
        </Link>
    )
}
