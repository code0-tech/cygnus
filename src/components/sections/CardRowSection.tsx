import { Reveal } from "@/components/animations/Reveal"
import { PictorCard } from "@/components/ui/PictorCard"
import { LinkButton } from "@/components/ui/LinkButton"
import { PlaygroundFrame } from "@/components/ui/PlaygroundFrame"
import { Section } from "@/components/ui/Section"
import type { CardRowLayoutBlock } from "@/lib/cms"
import { CARD_HOVER_FRAME, CARD_HOVER_MEDIA } from "@/lib/interactions"
import { getMediaObject, getMediaUrl } from "@/lib/media"
import { cn } from "@/lib/utils"
import type { Media } from "@/payload-types"
import Image from "next/image"
import { Children, type ReactNode } from "react"

interface CardRowSectionProps {
    content?: CardRowLayoutBlock | null
    children?: ReactNode
}

export function CardRowSection({ content, children }: CardRowSectionProps) {
    const cards = content?.cards?.filter((card) => Boolean(card.title)) ?? []
    const fallbackImages = Children.toArray(children)
    if (cards.length === 0) return null

    return (
        <Section
            heading={content?.sectionHeading}
            description={content?.sectionDescription}
            linkButton={content?.sectionLinkButton}
            funnelType={content?.sectionLayout ?? "left"}
            animation={{ preset: "none" }}
        >
            <div className="z-10 grid grid-cols-1 gap-12 lg:grid-cols-3 lg:gap-8">
                {cards.map((card, index) => {
                    const mediaImage = getMediaObject<Media>(card.image)
                    const imageUrl = getMediaUrl(mediaImage?.url)
                    const fallbackImage = fallbackImages[index]
                    const isPlayground = card.mediaType === "playground"

                    return (
                        <Reveal key={card.id ?? `${card.title}-${index}`} i={index} className="group/card h-full">
                            <PictorCard className={cn("group relative flex! h-full flex-col overflow-hidden p-2!", CARD_HOVER_FRAME)}>
                                {isPlayground ? (
                                    <div className="relative aspect-[243.476/160] overflow-hidden rounded-xl bg-primary/40">
                                        <PlaygroundFrame url={card.playgroundUrl} title={`${card.title} playground`} />
                                    </div>
                                ) : imageUrl ? (
                                    <div className="relative aspect-[243.476/160] overflow-hidden rounded-xl bg-primary/40">
                                        <Image src={imageUrl} alt={mediaImage?.alt ?? card.title ?? ""} fill sizes="(min-width: 1024px) 33vw, 100vw" className={cn("object-cover", CARD_HOVER_MEDIA)} />
                                    </div>
                                ) : (
                                    fallbackImage
                                )}

                                <div className="relative z-10 flex h-full flex-1 flex-col px-2 pb-2 pt-4">
                                    <h3 className="typo-small-card-title text-white">{card.title}</h3>
                                    {card.description && <p className="typo-body mt-1 text-secondary">{card.description}</p>}
                                    {card.link?.url && (
                                        <LinkButton href={card.link.url} className="mt-auto pt-4">
                                            {card.link.label}
                                        </LinkButton>
                                    )}
                                </div>
                            </PictorCard>
                        </Reveal>
                    )
                })}
            </div>
        </Section>
    )
}
