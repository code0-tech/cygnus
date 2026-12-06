import { HeroIntroItem } from "@/components/animations/HeroIntro"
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

// Each part animates either as a StaggerItem inside a StaggerContainer, or, with `delay`, on its own as a step of the
// hero intro sequence (see HERO_SEQUENCE).

/** Badge above a hero heading; links somewhere when a URL is set. */
export function HeroBadge({ badge, link, delay }: { badge?: string | null; link?: string | null; delay?: number }) {
    if (!badge) return null

    const content = link ? (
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
            )

    return delay === undefined ? <StaggerItem>{content}</StaggerItem> : <HeroIntroItem delay={delay}>{content}</HeroIntroItem>
}

/** Hero text lines from a CMS texts array, joined by line breaks. Empty lines are skipped. */
export function HeroTexts({ texts, className, delay }: { texts?: { text?: string | null }[] | null; className?: string; delay?: number }) {
    const lines = texts?.flatMap((item) => (item.text ? [item.text] : [])) ?? []
    if (lines.length === 0) return null

    const content = lines.map((text, index) => (
        <Fragment key={`${text}-${index}`}>
            {text}
            {index < lines.length - 1 && <br />}
        </Fragment>
    ))

    return delay === undefined ? (
        <StaggerItem as="p" className={className}>
            {content}
        </StaggerItem>
    ) : (
        <HeroIntroItem as="p" delay={delay} className={className}>
            {content}
        </HeroIntroItem>
    )
}

/** Hero call-to-action buttons. The CMS "filled" variant renders as the white primary button. */
export function HeroButtons({
    buttons,
    className,
    buttonClassName,
    delay,
    delayStep = 0.05,
}: {
    buttons?: HeroButton[] | null
    className?: string
    buttonClassName?: string
    /** First button's delay in the hero intro; each further button follows `delayStep` later. */
    delay?: number
    delayStep?: number
}) {
    const visibleButtons = buttons?.filter((button): button is HeroButton & { label: string; url: string } => Boolean(button.label && button.url)) ?? []
    if (visibleButtons.length === 0) return null

    const renderButton = (button: (typeof visibleButtons)[number]) => (
        <HapticButtonLink href={button.url} variant={button.variant === "filled" ? "white" : (button.variant ?? "normal")} className={buttonClassName}>
            {button.label}
        </HapticButtonLink>
    )
    const groupClassName = cn("mt-4 flex flex-col gap-2 sm:gap-4", className)

    if (delay === undefined) {
        return (
            <StaggerItem className={groupClassName}>
                {visibleButtons.map((button, index) => (
                    <Fragment key={`${button.label}-${button.id ?? index}`}>{renderButton(button)}</Fragment>
                ))}
            </StaggerItem>
        )
    }

    // Each button animates on its own; the wrapper takes the link's width rules so the row lays out as before.
    return (
        <div className={groupClassName}>
            {visibleButtons.map((button, index) => (
                <HeroIntroItem key={`${button.label}-${button.id ?? index}`} delay={delay + index * delayStep} className="w-full sm:w-auto">
                    {renderButton(button)}
                </HeroIntroItem>
            ))}
        </div>
    )
}
