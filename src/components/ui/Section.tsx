import { RevealHeadline } from "@/components/animations/RevealHeadline"
import { LinkButton } from "@/components/ui/LinkButton"
import { SectionMotion, type SectionAnimation } from "@/components/ui/SectionMotion"
import { FormattedText, getHeadingColorClassName } from "@/components/ui/FormattedText"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

interface SectionLink {
    label?: string | null
    url?: string | null
}

interface SectionProps {
    children: ReactNode
    /**
     * center: heading block centered above the content.
     * left: heading block left-aligned above the content.
     * split: heading block as a left column, content as a right column from lg.
     */
    funnelType?: "center" | "left" | "split"
    /** split only: content column on the left, heading block on the right from lg. */
    splitReverse?: boolean
    /** split only: centers both columns vertically instead of aligning them to the top. */
    splitCentered?: boolean
    className?: string
    heading?: string | null
    description?: string | null
    linkButton?: SectionLink | null
    /** Element shown to the right of a left-aligned heading block, e.g. a link or a toggle. */
    headerAction?: ReactNode
    /** From this breakpoint on the header action sits beside the heading block; below it, underneath. */
    headerActionBreakpoint?: "md" | "lg"
    showFunnel?: boolean
    showLinkButton?: boolean
    fullHeight?: boolean
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
    animation?: SectionAnimation
}

export function Section({
    heading,
    description,
    linkButton,
    headerAction,
    headerActionBreakpoint = "md",
    children,
    className,
    funnelType = "center",
    splitReverse = false,
    splitCentered = false,
    showFunnel = true,
    showLinkButton = true,
    fullHeight = false,
    animation,
    headingLevel = 2,
}: SectionProps) {
    const linkUrl = linkButton?.url?.trim()
    const showLink = showLinkButton && Boolean(linkUrl && linkButton?.label)
    const shouldShowFunnel = showFunnel && Boolean(heading || description || showLink || headerAction)
    const isCenter = funnelType === "center"
    const hasHeaderAction = Boolean(headerAction) && !isCenter

    const funnel = (
        <div className={cn("section-funnel flex min-w-0 flex-col gap-4", isCenter ? "items-center justify-center text-center" : "items-start text-left")}>
            {/* Animates word by word itself, so it is not a .section-stagger-item. */}
            {heading && <RevealHeadline as={`h${headingLevel}`} text={heading} className={cn("typo-section-title", getHeadingColorClassName(heading))} />}
            {description && (
                <p
                    className={cn(
                        "section-stagger-item typo-body relative z-10 text-secondary",
                        isCenter && "max-w-[90vw] text-center lg:w-1/2",
                        funnelType === "left" && (hasHeaderAction ? "max-w-2xl" : "max-w-[90vw] lg:w-1/2")
                    )}
                >
                    <FormattedText text={description} />
                </p>
            )}
            {showLink && (
                <div className="section-stagger-item">
                    <LinkButton href={linkUrl!}>{linkButton?.label}</LinkButton>
                </div>
            )}
            {headerAction && isCenter && <div className="section-stagger-item">{headerAction}</div>}
        </div>
    )

    if (funnelType === "split") {
        return (
            <SectionMotion animation={animation} className={className} fullHeight={fullHeight}>
                <div className={cn("grid w-full min-w-0 gap-10 lg:grid-cols-5 lg:gap-16", splitCentered && "lg:items-center")}>
                    {shouldShowFunnel && <div className={cn("min-w-0 lg:col-span-2", splitReverse && "lg:order-2")}>{funnel}</div>}
                    <div className={cn("min-w-0", shouldShowFunnel ? "lg:col-span-3" : "lg:col-span-5")}>{children}</div>
                </div>
            </SectionMotion>
        )
    }

    return (
        <SectionMotion animation={animation} className={className} fullHeight={fullHeight}>
            {shouldShowFunnel &&
                (hasHeaderAction ? (
                    <div className={cn("flex flex-col gap-6", headerActionBreakpoint === "lg" ? "lg:flex-row lg:items-end lg:justify-between" : "md:flex-row md:items-end md:justify-between")}>
                        {funnel}
                        <div className="shrink-0">{headerAction}</div>
                    </div>
                ) : (
                    funnel
                ))}
            {children}
        </SectionMotion>
    )
}
