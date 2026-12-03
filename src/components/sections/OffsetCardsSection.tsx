import { StaggerContainer, StaggerItem } from "@/components/animations/Stagger"
import { BulletList } from "@/components/ui/BulletList"
import { OptionalPictorCard } from "@/components/ui/PictorCard"
import { ImageMasks } from "@/components/ui/ImageMask"
import { LinkButton } from "@/components/ui/LinkButton"
import { PlaygroundFrame } from "@/components/ui/PlaygroundFrame"
import { Section } from "@/components/ui/Section"
import type { OffsetCardsLayoutBlock } from "@/lib/cms"
import { getMediaObject, getMediaUrl } from "@/lib/media"
import { cn, type AnimationPreset } from "@/lib/utils"
import type { Media } from "@/payload-types"
import Image from "next/image"
import { OffsetCardMotion } from "./client/OffsetCardMotion"

interface OffsetCardsSectionProps {
    content?: OffsetCardsLayoutBlock | null
}

const OFFSET_CARD_ANIMATION_SEQUENCE: Exclude<AnimationPreset, "none">[] = ["slide-left", "slide-right", "slide-left"]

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
                    const animationPreset = OFFSET_CARD_ANIMATION_SEQUENCE[index % OFFSET_CARD_ANIMATION_SEQUENCE.length]
                    const image = getMediaObject<Media>(item.image)
                    const imageUrl = getMediaUrl(image?.url)
                    const isPlayground = item.mediaType === "playground"
                    const cardPlacement = content.cardPlacement ?? "alternate"
                    const isCardLeft = cardPlacement === "left" || (cardPlacement === "alternate" && index % 2 !== 0)
                    const hasFrame = item.showImageBorder ?? true

                    return (
                        <OffsetCardMotion
                            key={item.id ?? item.label}
                            className={cn("flex w-full flex-col items-center gap-8", isCardLeft ? "lg:flex-row-reverse" : "lg:flex-row")}
                            index={index}
                            preset={animationPreset}
                        >
                            <StaggerContainer className="mt-4 hidden w-1/2 px-2 pb-2 text-left lg:block" delayChildren={0.06} staggerChildren={0.08}>
                                <StaggerItem as="p" className="text-xl font-semibold text-white lg:text-3xl">
                                    {item.title}
                                </StaggerItem>
                                <StaggerItem as="p" className="mt-3 max-w-xl text-base leading-7 text-secondary">
                                    {item.description}
                                </StaggerItem>
                                <BulletList points={item.bulletPoints} className="mt-5" />
                                {item.link?.label && item.link?.url && (
                                    <StaggerItem className="mt-5">
                                        <LinkButton href={item.link.url}>{item.link.label}</LinkButton>
                                    </StaggerItem>
                                )}
                            </StaggerContainer>
                            <OptionalPictorCard card={hasFrame} className={cn("w-full lg:w-2/3", hasFrame && "p-2!")}>
                                <div className={cn("relative aspect-video w-full overflow-hidden", hasFrame ? "rounded-xl bg-primary/40" : "rounded-2xl")}>
                                    {isPlayground ? (
                                        <PlaygroundFrame url={item.playgroundUrl} title={`${item.title} playground`} />
                                    ) : (
                                        imageUrl && <Image src={imageUrl} alt={image?.alt ?? item.title} fill sizes="(min-width: 768px) 66vw, 100vw" className="object-fill" />
                                    )}
                                    {/* Fade into whatever surrounds the media: the card surface when framed, the page otherwise. */}
                                    <ImageMasks sides={item.mask} className={cn(hasFrame && "from-[#191825]")} />
                                </div>
                            </OptionalPictorCard>
                            <StaggerContainer className="w-full px-2 pb-2 text-left lg:hidden" delayChildren={0.06} staggerChildren={0.08}>
                                <StaggerItem as="p" className="text-xl font-semibold tracking-tight text-white">
                                    {item.title}
                                </StaggerItem>
                                <StaggerItem as="p" className="mt-3 text-base leading-7 text-secondary">
                                    {item.description}
                                </StaggerItem>
                                <BulletList points={item.bulletPoints} className="mt-5 md:text-sm" />
                                {item.link?.label && item.link?.url && (
                                    <StaggerItem className="mt-5">
                                        <LinkButton href={item.link.url}>{item.link.label}</LinkButton>
                                    </StaggerItem>
                                )}
                            </StaggerContainer>
                        </OffsetCardMotion>
                    )
                })}
            </div>
        </Section>
    )
}
