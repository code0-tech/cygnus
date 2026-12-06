import { Reveal } from "@/components/animations/Reveal"
import { BulletList, hasBulletPoints } from "@/components/ui/BulletList"
import { OptionalPictorCard } from "@/components/ui/PictorCard"
import { ImageMasks } from "@/components/ui/ImageMask"
import { LinkButton } from "@/components/ui/LinkButton"
import { PlaygroundFrame } from "@/components/ui/PlaygroundFrame"
import { Section } from "@/components/ui/Section"
import type { OffsetCardsLayoutBlock } from "@/lib/cms"
import { CARD_HOVER_FRAME, CARD_HOVER_MEDIA } from "@/lib/interactions"
import { getMediaObject, getMediaUrl } from "@/lib/media"
import { stagger } from "@/lib/motion"
import { cn } from "@/lib/utils"
import type { Media } from "@/payload-types"
import Image from "next/image"

interface OffsetCardsSectionProps {
    content?: OffsetCardsLayoutBlock | null
}

export function OffsetCardsSection({ content }: OffsetCardsSectionProps) {
    if (!content?.cards?.length) return null

    return (
        <Section
            heading={content.sectionHeading}
            description={content.sectionDescription}
            linkButton={content.sectionLinkButton}
            funnelType={content.sectionLayout ?? "center"}
            animation={{ preset: "none" }}
        >
            <div className="relative flex w-full flex-col items-stretch gap-12">
                {content.cards.map((item, index) => {
                    const image = getMediaObject<Media>(item.image)
                    const imageUrl = getMediaUrl(image?.url)
                    const isPlayground = item.mediaType === "playground"
                    const cardPlacement = content.cardPlacement ?? "alternate"
                    const isCardLeft = cardPlacement === "left" || (cardPlacement === "alternate" && index % 2 !== 0)
                    const hasFrame = item.showImageBorder ?? true
                    // The card's text follows the card itself: its group starts one step after the card.
                    const textStart = stagger(index + 1)
                    const linkIndex = hasBulletPoints(item.bulletPoints) ? 3 : 2

                    return (
                        <Reveal
                            key={item.id ?? item.label}
                            className={cn("group/card flex w-full flex-col items-center gap-8", isCardLeft ? "lg:flex-row-reverse" : "lg:flex-row")}
                            i={index}
                        >
                            <div className="mt-4 hidden w-1/2 px-2 pb-2 text-left lg:block">
                                <Reveal as="p" i={0} start={textStart} className="typo-title text-white">
                                    {item.title}
                                </Reveal>
                                <Reveal as="p" i={1} start={textStart} className="typo-body mt-3 max-w-xl text-secondary">
                                    {item.description}
                                </Reveal>
                                <BulletList points={item.bulletPoints} className="mt-5" reveal={{ i: 2, start: textStart }} />
                                {item.link?.label && item.link?.url && (
                                    <Reveal i={linkIndex} start={textStart} className="mt-5">
                                        <LinkButton href={item.link.url}>{item.link.label}</LinkButton>
                                    </Reveal>
                                )}
                            </div>
                            <OptionalPictorCard card={hasFrame} className={cn("w-full lg:w-2/3", hasFrame && cn("p-2!", CARD_HOVER_FRAME))}>
                                <div className={cn("relative aspect-video w-full overflow-hidden", hasFrame ? "rounded-xl bg-primary/40" : "rounded-2xl")}>
                                    {isPlayground ? (
                                        <PlaygroundFrame url={item.playgroundUrl} title={`${item.title} playground`} />
                                    ) : (
                                        imageUrl && <Image src={imageUrl} alt={image?.alt ?? item.title} fill sizes="(min-width: 768px) 66vw, 100vw" className={cn("object-fill", CARD_HOVER_MEDIA)} />
                                    )}
                                    {/* Fade into whatever surrounds the media: the card surface when framed, the page otherwise. */}
                                    <ImageMasks sides={item.mask} className={cn(hasFrame && "from-[#191825]")} />
                                </div>
                            </OptionalPictorCard>
                            <div className="w-full px-2 pb-2 text-left lg:hidden">
                                <Reveal as="p" i={0} start={textStart} className="typo-title text-white">
                                    {item.title}
                                </Reveal>
                                <Reveal as="p" i={1} start={textStart} className="typo-body mt-3 text-secondary">
                                    {item.description}
                                </Reveal>
                                <BulletList points={item.bulletPoints} className="mt-5" reveal={{ i: 2, start: textStart }} />
                                {item.link?.label && item.link?.url && (
                                    <Reveal i={linkIndex} start={textStart} className="mt-5">
                                        <LinkButton href={item.link.url}>{item.link.label}</LinkButton>
                                    </Reveal>
                                )}
                            </div>
                        </Reveal>
                    )
                })}
            </div>
        </Section>
    )
}
