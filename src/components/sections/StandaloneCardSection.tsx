import { StaggerContainer, StaggerItem } from "@/components/animations/Stagger"
import { BulletList } from "@/components/ui/BulletList"
import { PICTOR_SECONDARY_SURFACE } from "@/components/ui/Frame"
import { LinkButton } from "@/components/ui/LinkButton"
import { PlaygroundFrame } from "@/components/ui/PlaygroundFrame"
import { Section } from "@/components/ui/Section"
import type { StandaloneCardLayoutBlock } from "@/lib/cms"
import { getMediaObject, getMediaUrl } from "@/lib/media"
import { cn } from "@/lib/utils"
import type { Media } from "@/payload-types"
import Image from "next/image"

interface StandaloneCardSectionProps {
    content?: StandaloneCardLayoutBlock | null
}

function StandaloneCardContent({ content }: { content: StandaloneCardLayoutBlock }) {
    return (
        <StaggerContainer className="flex flex-col gap-4 text-left" delayChildren={0.04} staggerChildren={0.08}>
            <StaggerItem as="h2" className="max-w-xl text-2xl font-semibold leading-tight text-white md:text-3xl">
                {content.title}
            </StaggerItem>

            {content.description && (
                <StaggerItem as="p" className="max-w-xl text-base leading-7 text-secondary">
                    {content.description}
                </StaggerItem>
            )}

            <BulletList points={content.bulletPoints} />

            {content.link?.label && content.link?.url && (
                <StaggerItem className="mt-2">
                    <LinkButton href={content.link.url}>{content.link.label}</LinkButton>
                </StaggerItem>
            )}
        </StaggerContainer>
    )
}

export function StandaloneCardSection({ content }: StandaloneCardSectionProps) {
    if (!content || !content.title) return null

    const image = getMediaObject<Media>(content.image)
    const imageUrl = getMediaUrl(image?.url)
    const isPlayground = content.mediaType === "playground"
    const showImageBorder = content.showImageBorder ?? true
    // Rendering at intrinsic size needs the stored dimensions; without them the image falls back to filling the area.
    const fitsImage = !isPlayground && content.imageFit === "contain" && Boolean(imageUrl && image?.width && image?.height)

    return (
        <Section showFunnel={false} animation={{ preset: "none" }}>
            {/* Pictor secondary card like the ScrollCards: text left, media always right; on small screens the media moves below the text. */}
            <div
                className={cn(
                    PICTOR_SECONDARY_SURFACE,
                    "relative grid h-[min(85svh,918px)] w-full gap-3 overflow-x-hidden overflow-y-auto rounded-2xl p-3 md:h-[min(85dvh,918px)] md:grid-cols-2 md:overflow-hidden"
                )}
            >
                <div className="flex flex-col justify-center p-5 sm:p-8 md:p-12">
                    <StandaloneCardContent content={content} />
                </div>

                {fitsImage ? (
                    // "Fit" keeps the aspect ratio: the image grows until it touches the width or the height of the area,
                    // so no empty frame shows around it. cqw/cqh refer to the size of this container.
                    <div className="relative flex min-h-64 w-full min-w-0 items-center justify-center [container-type:size] md:h-full md:min-h-0">
                        <div
                            className={cn("relative overflow-hidden rounded-xl", showImageBorder && "border border-white/10")}
                            style={{ aspectRatio: `${image?.width} / ${image?.height}`, width: `min(100cqw, 100cqh * ${image?.width} / ${image?.height})` }}
                        >
                            <Image src={imageUrl} alt={image?.alt ?? content.title} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-center" />
                        </div>
                    </div>
                ) : (
                    <div className={cn("relative min-h-64 w-full overflow-hidden rounded-xl bg-white/2 md:h-full", showImageBorder && "border border-white/10")}>
                        {isPlayground ? (
                            <PlaygroundFrame url={content.playgroundUrl} title={`${content.title} playground`} />
                        ) : (
                            imageUrl && <Image src={imageUrl} alt={image?.alt ?? content.title} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-center" />
                        )}
                    </div>
                )}
            </div>
        </Section>
    )
}
