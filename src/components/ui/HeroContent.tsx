import { StaggerItem } from "@/components/animations/Stagger"
import { HapticButtonLink, type ButtonVariant } from "@/components/ui/HapticButtonLink"
import { StableBadge } from "@/components/ui/StableBadge"
import { cn } from "@/lib/utils"
import { IconArrowRight } from "@tabler/icons-react"
import Link from "next/link"
import { Fragment } from "react"

interface HeroButton {
    id?: string | null
    label?: string | null
    url?: string | null
    variant?: Exclude<ButtonVariant, "white"> | null
}

/** Badge above a hero heading; links somewhere when a URL is set. */
export function HeroBadge({ badge, link }: { badge?: string | null; link?: string | null }) {
    if (!badge) return null

    return (
        <StaggerItem>
            {link ? (
                <Link href={link}>
                    <StableBadge className="group relative z-10 cursor-pointer px-3 text-xs" color="info">
                        {badge}
                        <IconArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                    </StableBadge>
                </Link>
            ) : (
                <StableBadge className="relative z-10 px-3 text-xs" color="info">
                    {badge}
                </StableBadge>
            )}
        </StaggerItem>
    )
}

/** Hero text lines from a CMS texts array, joined by line breaks. Empty lines are skipped. */
export function HeroTexts({ texts, className }: { texts?: { text?: string | null }[] | null; className?: string }) {
    const lines = texts?.flatMap((item) => (item.text ? [item.text] : [])) ?? []
    if (lines.length === 0) return null

    return (
        <StaggerItem as="p" className={className}>
            {lines.map((text, index) => (
                <Fragment key={`${text}-${index}`}>
                    {text}
                    {index < lines.length - 1 && <br />}
                </Fragment>
            ))}
        </StaggerItem>
    )
}

/** Hero call-to-action buttons. The CMS "filled" variant renders as the white primary button. */
export function HeroButtons({ buttons, className, buttonClassName }: { buttons?: HeroButton[] | null; className?: string; buttonClassName?: string }) {
    const visibleButtons = buttons?.filter((button): button is HeroButton & { label: string; url: string } => Boolean(button.label && button.url)) ?? []
    if (visibleButtons.length === 0) return null

    return (
        <StaggerItem className={cn("mt-4 flex flex-col gap-2 sm:gap-4", className)}>
            {visibleButtons.map((button, index) => (
                <HapticButtonLink
                    href={button.url}
                    key={`${button.label}-${button.id ?? index}`}
                    variant={button.variant === "filled" ? "white" : (button.variant ?? "normal")}
                    className={buttonClassName}
                >
                    {button.label}
                </HapticButtonLink>
            ))}
        </StaggerItem>
    )
}
