import { StaggerContainer, StaggerItem } from "@/components/animations/Stagger"
import { Section } from "@/components/ui/Section"
import type { HeroLayoutBlock } from "@/lib/cms"
import { getMediaObject, getMediaUrl } from "@/lib/media"
import { cn } from "@/lib/utils"
import Image from "next/image"
import Grainient from "../ui/Granient"
import { HeroBadge, HeroButtons, HeroTexts } from "../ui/HeroContent"
import { ProductHuntBadge } from "./client/ProductHuntBadge"

interface HeroSectionProps {
    content?: HeroLayoutBlock | null
}

export function HeroSection({ content }: HeroSectionProps) {
    if (!content?.heading) return

    const centered = Boolean(content.centered)
    const heroImage = getMediaObject(content.image)
    const resolvedImageSrc = getMediaUrl(heroImage?.url)
    const hasHeroImage = Boolean(resolvedImageSrc)
    const resolvedImageAlt = heroImage?.alt || content.heading
    const grainientColors = {
        color1: content.grainientColors?.color1 ?? undefined,
        color2: content.grainientColors?.color2 ?? undefined,
        color3: content.grainientColors?.color3 ?? undefined,
        backgroundColor: content.grainientColors?.backgroundColor ?? undefined,
    }

    if (centered) {
        return (
            <Section showFunnel={false}>
                <div
                    className={cn(
                        "relative isolate overflow-hidden rounded-3xl border border-white/5 bg-[linear-gradient(160deg,rgba(255,255,255,0.08),rgba(255,255,255,0.02)_28%,rgba(8,10,20,0.92)_100%)]",
                        hasHeroImage ? "h-[min(85svh,918px)] md:h-[min(85dvh,918px)]" : "h-fit"
                    )}
                >
                    <Grainient {...grainientColors} />
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(180deg,rgba(5,8,18,0.68)_0%,rgba(5,8,18,0.4)_34%,transparent_68%)]" />
                    <StaggerContainer className="relative z-20 flex flex-col items-center justify-center gap-10 p-8 lg:p-16">
                        <div className="flex w-full max-w-6xl flex-col items-center gap-4">
                            <HeroBadge badge={content.badge} link={content.badge_link} />

                            <StaggerItem as="h1" className="relative z-10 text-balance text-3xl font-extrabold text-white lg:text-5xl text-center">
                                {content.heading}
                            </StaggerItem>

                            <HeroTexts texts={content.texts} className="relative z-10 max-w-2xl text-base text-pretty text-secondary lg:text-xl text-center" />

                            <HeroButtons buttons={content.buttons} className="w-full items-center sm:w-auto sm:flex-row sm:flex-wrap" />
                        </div>

                        {hasHeroImage && (
                            <div className="w-full max-w-6xl">
                                <div
                                    className="rounded-[1.3rem] border border-white/10 bg-light p-1"
                                    style={content.imageBackground?.trim() ? { backgroundColor: content.imageBackground.trim() } : undefined}
                                >
                                    <div className="relative overflow-hidden rounded-2xl">
                                        <Image
                                            src={resolvedImageSrc}
                                            alt={resolvedImageAlt}
                                            height={620}
                                            width={1200}
                                            priority
                                            fetchPriority="high"
                                            sizes="(min-width: 1024px) 72rem, 100vw"
                                            className="block rounded-2xl"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </StaggerContainer>
                </div>
            </Section>
        )
    }

    return (
        <Section showFunnel={false}>
            <div
                className={cn(
                    "relative isolate overflow-hidden rounded-3xl border border-white/5 bg-[linear-gradient(160deg,rgba(255,255,255,0.08),rgba(255,255,255,0.02)_28%,rgba(8,10,20,0.92)_100%)]",
                    hasHeroImage ? "h-[min(85svh,918px)] md:h-[min(85dvh,918px)]" : "h-fit"
                )}
            >
                <ProductHuntBadge />

                <Grainient />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 z-10 w-full bg-[radial-gradient(circle_at_18%_24%,rgba(5,8,18,0.68),transparent_40%),linear-gradient(90deg,rgba(5,8,18,0.56)_0%,rgba(5,8,18,0.28)_34%,transparent_62%)] lg:w-[56%]"
                />

                <StaggerContainer className={"relative z-20 flex h-full flex-col items-center justify-between gap-8 rounded-3xl p-8 lg:flex-row lg:p-16"}>
                    <div className={cn("flex w-full flex-col gap-4 text-start", hasHeroImage ? "lg:w-2/5" : "lg:max-w-3xl")}>
                        <HeroBadge badge={content.badge} link={content.badge_link} />

                        <StaggerItem as="h1" className="relative z-10 font-extrabold text-3xl lg:text-4xl text-white text-balance">
                            {content.heading}
                        </StaggerItem>

                        <HeroTexts texts={content.texts} className="relative z-10 text-secondary text-base lg:text-xl text-pretty" />

                        <HeroButtons buttons={content.buttons} />
                    </div>
                    {hasHeroImage && (
                        <div className="h-auto w-full lg:w-4/5 lg:-mr-56">
                            <div
                                className="rounded-[1.3rem] border border-white/10 bg-light p-1 lg:rounded-l-[1.3rem] lg:rounded-r-none"
                                style={content.imageBackground?.trim() ? { backgroundColor: content.imageBackground.trim() } : undefined}
                            >
                                <div className="relative overflow-hidden rounded-2xl lg:rounded-l-2xl lg:rounded-r-none">
                                    <Image
                                        src={resolvedImageSrc}
                                        alt={resolvedImageAlt}
                                        height={620}
                                        width={900}
                                        priority
                                        fetchPriority="high"
                                        sizes="(min-width: 1024px) 60vw, 100vw"
                                        className="block rounded-2xl lg:rounded-l-2xl lg:rounded-r-none"
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </StaggerContainer>
            </div>
        </Section>
    )
}
