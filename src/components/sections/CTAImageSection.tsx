import { StaggerContainer, StaggerItem } from "@/components/animations/Stagger"
import { HeroButtons, HeroTexts } from "@/components/ui/HeroContent"
import { OptionalPictorCard } from "@/components/ui/PictorCard"
import { ImageMasks } from "@/components/ui/ImageMask"
import { PlaygroundFrame } from "@/components/ui/PlaygroundFrame"
import { Section } from "@/components/ui/Section"
import type { CTAImageLayoutBlock } from "@/lib/cms"
import { getMediaObject, getMediaUrl } from "@/lib/media"
import { cn } from "@/lib/utils"
import type { Media } from "@/payload-types"
import Image from "next/image"

interface CTAImageSectionProps {
    content?: CTAImageLayoutBlock | null
}

export function CTAImageSection({ content }: CTAImageSectionProps) {
    if (!content?.title) return null

    const image = getMediaObject<Media>(content.image)
    const imageUrl = getMediaUrl(image?.url) || "/code0_software.png"
    const imageWidth = image?.width || 900
    const imageHeight = image?.height || 620
    const showCard = content.showCard !== false
    const showImageBorder = content.showImageBorder ?? true
    const isPlayground = content.mediaType === "playground"

    return (
        <Section showFunnel={false} animation={{ preset: "none" }}>
            <OptionalPictorCard card={showCard} className={cn("relative isolate", showCard && "overflow-hidden rounded-3xl! p-0!")}>
                {showCard && (
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-full bg-[radial-gradient(circle_at_18%_24%,rgba(5,8,18,0.68),transparent_40%),linear-gradient(90deg,rgba(5,8,18,0.56)_0%,rgba(5,8,18,0.28)_34%,transparent_62%)] lg:w-[56%]"
                    />
                )}

                <StaggerContainer className={cn("relative z-20 flex min-h-0 flex-col items-center justify-between gap-8 lg:flex-row", showCard ? "rounded-3xl p-8 lg:p-16" : "p-0")}>
                    <div className={cn("flex w-full flex-col gap-4 text-center lg:text-start", showCard ? "lg:w-2/5" : "lg:w-[42%]")}>
                        <StaggerItem as="h2" className={cn("relative z-10 text-balance text-white", showCard ? "typo-card-title" : "typo-section-title")}>
                            {content.title}
                        </StaggerItem>

                        <HeroTexts texts={content.texts} className="typo-body relative z-10 text-pretty text-secondary" />

                        <HeroButtons buttons={content.buttons} />
                    </div>

                    <div className={cn("h-auto w-full", showCard ? "lg:w-4/5 lg:-mr-56" : "lg:w-[58%]")}>
                        <OptionalPictorCard card={showImageBorder} className={cn(showImageBorder && "p-2!", showImageBorder && showCard && "lg:rounded-r-none!")}>
                            <div className={cn("relative overflow-hidden", showCard ? "rounded-2xl lg:rounded-l-2xl lg:rounded-r-none" : "rounded-2xl")}>
                                {isPlayground ? (
                                    <div className="relative aspect-video w-full">
                                        <PlaygroundFrame url={content.playgroundUrl} title={`${content.title} playground`} />
                                    </div>
                                ) : (
                                    <Image
                                        src={imageUrl}
                                        alt={image?.alt || content.title}
                                        height={imageHeight}
                                        width={imageWidth}
                                        sizes="(min-width: 1024px) 60vw, 100vw"
                                        className={cn("block h-auto w-full", showCard ? "rounded-2xl lg:rounded-l-2xl lg:rounded-r-none" : "rounded-2xl")}
                                    />
                                )}
                                {/* Fade into whatever surrounds the media: the frame surface when framed, the page otherwise. */}
                                <ImageMasks sides={content.imageMask} className={cn(showImageBorder && "from-[#191825]")} />
                            </div>
                        </OptionalPictorCard>
                    </div>
                </StaggerContainer>
            </OptionalPictorCard>
        </Section>
    )
}
