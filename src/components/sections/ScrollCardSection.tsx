"use client"

import { StaggerContainer, StaggerItem } from "@/components/animations/Stagger"
import { LinkButton } from "@/components/ui/LinkButton"
import { PlaygroundFrame } from "@/components/ui/PlaygroundFrame"
import { Section } from "@/components/ui/Section"
import type { ScrollCardsLayoutBlock } from "@/lib/cms"
import { getMediaUrl } from "@/lib/media"
import { cn } from "@/lib/utils"
import type { Media } from "@/payload-types"
import { Card } from "@code0-tech/pictor"
import Image from "next/image"
import { ScrollCardPinning } from "./client/ScrollCardPinning"

interface ScrollCardSectionProps {
    content?: ScrollCardsLayoutBlock | null
}

type ScrollCardItem = NonNullable<ScrollCardsLayoutBlock["items"]>[number]

function getImage(image: number | Media | null | undefined) {
    return typeof image === "object" ? image : null
}

function ScrollCardContent({ item }: { item: ScrollCardItem }) {
    const bulletPoints = item.bulletPoints?.filter(Boolean) ?? []

    return (
        <StaggerContainer className="flex flex-col gap-4 text-left" delayChildren={0.04} staggerChildren={0.08}>
            <StaggerItem as="h3" y={14} duration={0.38} className="max-w-xl text-2xl font-semibold leading-tight text-white md:text-3xl">
                {item.title}
            </StaggerItem>

            {item.description && (
                <StaggerItem as="p" y={14} duration={0.38} className="max-w-xl text-base leading-7 text-secondary">
                    {item.description}
                </StaggerItem>
            )}

            {bulletPoints.length > 0 && (
                <StaggerItem as="ul" y={14} duration={0.38} className="grid gap-2 text-sm text-secondary md:text-base">
                    {bulletPoints.map((point, pointIndex) => (
                        <li key={`${item.id ?? item.title}-point-${pointIndex}`} className="flex items-start gap-3">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                            <span>{point}</span>
                        </li>
                    ))}
                </StaggerItem>
            )}

            {item.link?.label && item.link?.url && (
                <StaggerItem y={14} duration={0.38} className="mt-2">
                    <LinkButton href={item.link.url}>{item.link.label}</LinkButton>
                </StaggerItem>
            )}
        </StaggerContainer>
    )
}

export function ScrollCardSection({ content }: ScrollCardSectionProps) {
    const items = content?.items?.filter((item) => Boolean(item.title)) ?? []
    if (items.length === 0) return null

    return (
        <Section heading={content?.sectionHeading} description={content?.sectionDescription} linkButton={content?.sectionLinkButton} funnelType="left" animation={{ preset: "none" }} className="gap-12">
            <ScrollCardPinning itemCount={items.length}>
                {items.map((item, index) => {
                    const image = getImage(item.image)
                    const imageUrl = getMediaUrl(image?.url)
                    const isPlayground = item.mediaType === "playground"
                    const showImageBorder = item.showImageBorder ?? true
                    // Rendering at intrinsic size needs the stored dimensions; without them the image falls back to filling the area.
                    const fitsImage = !isPlayground && item.imageFit === "contain" && Boolean(imageUrl && image?.width && image?.height)

                    return (
                        <article
                            data-scroll-card-article
                            key={item.id ?? `${item.title}-${index}`}
                            className="absolute inset-0 flex items-center justify-center will-change-transform"
                            style={{
                                opacity: 1,
                                transform: `translate3d(0, ${index === 0 ? "0" : "calc(100% + 6rem)"}, 0)`,
                                zIndex: index + 1,
                            }}
                        >
                            {/* The text sits left and the media always right; on small screens the media moves below the text.
                                Pictor's .card sets display: block, so the grid needs !important to apply. */}
                            <Card color="secondary" className="grid! h-full w-full gap-3 overflow-x-hidden overflow-y-auto p-3! md:grid-cols-2 md:overflow-hidden">
                                <div className="flex flex-col justify-center p-5 sm:p-8 md:p-12">
                                    <ScrollCardContent item={item} />
                                </div>

                                {fitsImage ? (
                                    // "Fit" keeps the aspect ratio: the image grows until it touches the width or the height of the area,
                                    // so no empty frame shows around it. cqw/cqh refer to the size of this container.
                                    <div className="relative flex min-h-64 w-full min-w-0 items-center justify-center [container-type:size] md:h-full md:min-h-0">
                                        <div
                                            className={cn("relative overflow-hidden rounded-xl", showImageBorder && "border border-white/10")}
                                            style={{ aspectRatio: `${image?.width} / ${image?.height}`, width: `min(100cqw, 100cqh * ${image?.width} / ${image?.height})` }}
                                        >
                                            <Image src={imageUrl} alt={image?.alt ?? item.title} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-center" />
                                        </div>
                                    </div>
                                ) : (
                                    <div className={cn("relative min-h-64 w-full overflow-hidden rounded-xl bg-white/2 md:h-full", showImageBorder && "border border-white/10")}>
                                        {isPlayground ? (
                                            <PlaygroundFrame url={item.playgroundUrl} title={`${item.title} playground`} />
                                        ) : (
                                            imageUrl && <Image src={imageUrl} alt={image?.alt ?? item.title} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-center" />
                                        )}
                                    </div>
                                )}
                            </Card>
                        </article>
                    )
                })}
            </ScrollCardPinning>
        </Section>
    )
}
