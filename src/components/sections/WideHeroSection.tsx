import { RevealHeadline } from "@/components/animations/RevealHeadline"
import { StaggerContainer, StaggerItem } from "@/components/animations/Stagger"
import { Section } from "@/components/ui/Section"
import { StableBadge } from "@/components/ui/StableBadge"
import { HapticButtonLink } from "@/components/ui/HapticButtonLink"
import { LazyGrainient } from "@/components/ui/LazyGrainient"
import type { WideHeroLayoutBlock } from "@/lib/cms"
import { getMediaUrl } from "@/lib/media"
import { cn } from "@/lib/utils"
import type { Media } from "@code0-tech/cygnus-cms/types"
import { IconArrowRight } from "@tabler/icons-react"
import Image from "next/image"
import Link from "next/link"
import { Fragment } from "react"

interface WideHeroSectionProps {
    content?: WideHeroLayoutBlock | null
}

const IMAGE_MASK_CLASSES = {
    top: "inset-x-0 top-0 h-1/3 bg-linear-to-b from-primary to-transparent",
    right: "inset-y-0 right-0 w-1/3 bg-linear-to-l from-primary to-transparent",
    bottom: "inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-primary to-transparent",
    left: "inset-y-0 left-0 w-1/3 bg-linear-to-r from-primary to-transparent",
} as const

const DEFAULT_COLORS = ["#6ee7a0", "#3b5bdb", "#5b3fd6"]

export function WideHeroSection({ content }: WideHeroSectionProps) {
    if (!content?.heading) return null

    const texts = content.texts?.flatMap((item) => (item.text ? [item.text] : [])) ?? []
    const buttons = content.buttons?.filter((button) => Boolean(button.label && button.url)) ?? []
    const image = content.image && typeof content.image === "object" ? (content.image as Media) : null
    const imageUrl = getMediaUrl(image?.url) || "/code0_software.png"
    const imageWidth = image?.width || 1200
    const imageHeight = image?.height || 675
    const configuredColors = [content.colors?.color1, content.colors?.color2, content.colors?.color3].flatMap((color) => {
        const value = color?.trim()
        return value ? [value] : []
    })
    const colors = configuredColors.length > 0 ? configuredColors : DEFAULT_COLORS
    // The frame's Grainient takes the configured colors in order; missing ones repeat the last configured color.
    const grainientColors = {
        color1: colors[0],
        color2: colors[1] ?? colors[0],
        color3: colors[2] ?? colors[1] ?? colors[0],
    }

    return (
        <Section showFunnel={false} animation={{ preset: "none" }} className="-mt-16 overflow-hidden lg:-mt-20">
            <div className="relative isolate w-full bg-primary">
                <StaggerContainer className="relative z-20 mx-auto flex w-full flex-col items-center pt-28 text-center sm:pt-32 lg:pt-40">
                    <div className="flex w-full max-w-3xl flex-col items-center">
                        {content.badge && (
                            <StaggerItem>
                                {content.badge_link ? (
                                    <Link href={content.badge_link}>
                                        <StableBadge className="group relative z-10 cursor-pointer px-3 text-xs" color="info">
                                            {content.badge}
                                            <IconArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                                        </StableBadge>
                                    </Link>
                                ) : (
                                    <StableBadge className="relative z-10 px-3 text-xs" color="info">
                                        {content.badge}
                                    </StableBadge>
                                )}
                            </StaggerItem>
                        )}

                        <RevealHeadline as="h1" text={content.heading} delayStart={0.3} className="typo-section-title mt-6 text-balance text-white" />

                        {texts.length > 0 && (
                            <StaggerItem as="p" className="typo-body mt-6 max-w-2xl text-pretty text-white/80">
                                {texts.map((text, index) => (
                                    <Fragment key={`${text}-${index}`}>
                                        {text}
                                        {index < texts.length - 1 && <br />}
                                    </Fragment>
                                ))}
                            </StaggerItem>
                        )}

                        {buttons.length > 0 && (
                            <StaggerItem className="mt-8 flex w-full flex-col items-center justify-center gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:gap-3">
                                {buttons.map((button, index) => (
                                    <HapticButtonLink
                                        href={button.url}
                                        key={`${button.label}-${button.id ?? index}`}
                                        variant={button.variant ?? "normal"}
                                        className={cn("w-full sm:w-auto", button.variant === "filled" && "bg-white/80! text-primary! hover:bg-white!")}
                                    >
                                        {button.label}
                                    </HapticButtonLink>
                                ))}
                            </StaggerItem>
                        )}
                    </div>

                    <StaggerItem className="relative mt-16 w-full lg:mt-20">
                        <div className="relative isolate overflow-hidden rounded-t-3xl px-3 pt-3 sm:px-6 sm:pt-6 lg:rounded-t-[2.5rem] lg:px-14 lg:pt-14">
                            {/* Grainient glow frame: strongest along the top edge, fading out towards the bottom */}
                            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-t-[inherit] opacity-70 mask-[linear-gradient(to_bottom,black,transparent_85%)]">
                                <LazyGrainient {...grainientColors} />
                            </div>
                            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 rounded-t-[inherit] border border-b-0 border-white/10" />

                            <div className={cn("relative overflow-hidden rounded-t-xl bg-primary lg:rounded-t-2xl", (content.showImageBorder ?? true) && "border border-b-0 border-white/10")}>
                                <Image
                                    src={imageUrl}
                                    alt={image?.alt || content.heading}
                                    width={imageWidth}
                                    height={imageHeight}
                                    priority
                                    fetchPriority="high"
                                    sizes="(min-width: 1400px) 1288px, 100vw"
                                    className="block h-auto w-full"
                                />
                                {content.mask?.map((side) => (
                                    <div key={side} aria-hidden="true" className={cn("pointer-events-none absolute z-10", IMAGE_MASK_CLASSES[side])} />
                                ))}
                            </div>
                        </div>

                        {/* Fade the frame into the page background */}
                        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1/3 bg-linear-to-t from-primary to-transparent" />
                    </StaggerItem>
                </StaggerContainer>
            </div>
        </Section>
    )
}
