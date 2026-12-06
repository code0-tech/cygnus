import { RevealHeadline } from "@/components/animations/RevealHeadline"
import { ActionHub } from "@/components/actions/ActionHub"
import { StaggerContainer, StaggerItem } from "@/components/animations/Stagger"
import { Section } from "@/components/ui/Section"
import { HeroBadge, HeroButtons } from "@/components/ui/HeroContent"
import { getActions, type ActionItem } from "@/lib/cms"
import type { AppLocale } from "@/lib/i18n"
import { SurfaceHighlight } from "@/components/ui/SurfaceHighlight"
import { LazyGrainient } from "@/components/ui/LazyGrainient"
import { PictorCard } from "@/components/ui/PictorCard"

type ActionHeroContent = {
    badge?: string | null
    badge_link?: string | null
    heading?: string | null
    texts?: { text?: string | null }[] | null
    buttons?: { label?: string | null; url?: string | null; variant?: "none" | "normal" | "outlined" | "filled" | null }[] | null
    grainientColors?: {
        color1?: string | null
        color2?: string | null
        color3?: string | null
        backgroundColor?: string | null
    } | null
}

const ACTION_GRAINIENT_DEFAULTS = {
    color1: "#72f896",
    color2: "#7472f8",
    color3: "#13102d",
    backgroundColor: "#13102d",
} as const

const HUB_SATELLITE_COUNT = 5

/** Icons for the hub around Code0: related actions first, then other actions; never the action itself or a repeated icon. */
async function getHubSatelliteIcons(action: ActionItem, locale: AppLocale) {
    const related = (action.references ?? []).filter((reference): reference is ActionItem => typeof reference === "object")
    const candidates = [...related, ...(await getActions(locale))]
    const icons = new Set<string>()

    for (const candidate of candidates) {
        const icon = candidate.icon?.trim()
        if (!icon || candidate.id === action.id || icon === action.icon) continue
        icons.add(icon)
        if (icons.size === HUB_SATELLITE_COUNT) break
    }

    return [...icons]
}

export async function ActionHeroSection({ action, locale, content }: { action: ActionItem; locale: AppLocale; content?: ActionHeroContent | null }) {
    const configuredHeading = content?.heading?.trim()
    const heading = configuredHeading ? configuredHeading.replaceAll("{}", action.title) : action.title
    const description = content?.texts?.flatMap((text) => (text.text?.trim() ? [text.text.trim()] : [])).join("\n") || action.description
    const grainientColors = {
        color1: action.brandColor1?.trim() || content?.grainientColors?.color1?.trim() || ACTION_GRAINIENT_DEFAULTS.color1,
        color2: action.brandColor2?.trim() || content?.grainientColors?.color2?.trim() || ACTION_GRAINIENT_DEFAULTS.color2,
        color3: content?.grainientColors?.color3?.trim() || ACTION_GRAINIENT_DEFAULTS.color3,
        backgroundColor: content?.grainientColors?.backgroundColor?.trim() || ACTION_GRAINIENT_DEFAULTS.backgroundColor,
    }
    const satelliteIcons = await getHubSatelliteIcons(action, locale)

    return (
        <Section showFunnel={false} className="w-full">
            <PictorCard className="min-h-[min(58svh,620px)] overflow-hidden rounded-3xl! p-0! lg:h-[min(62dvh,680px)]">
                <LazyGrainient {...grainientColors} />
                <SurfaceHighlight />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-1 bg-[linear-gradient(90deg,rgba(5,8,18,0.64)_0%,rgba(5,8,18,0.4)_42%,rgba(5,8,18,0.16)_100%)]" />
                <StaggerContainer className="relative z-10 flex h-full flex-col items-center justify-between gap-8 p-8 lg:flex-row lg:p-16">
                    <div className="flex w-full flex-col gap-4 text-left lg:w-1/2">
                        <HeroBadge badge={content?.badge} link={content?.badge_link} />
                        <RevealHeadline as="h1" text={heading} delayStart={0.3} className="typo-card-title text-balance text-white" />
                        {description && (
                            <StaggerItem as="p" className="typo-body max-w-2xl whitespace-pre-line text-secondary">
                                {description}
                            </StaggerItem>
                        )}
                        <HeroButtons buttons={content?.buttons} />
                    </div>
                    {/* The hub is drawn at 352px and scaled down below lg so it fits next to or under the text. */}
                    <StaggerItem className="flex w-full items-center justify-center lg:w-1/2">
                        <div className="relative size-66 sm:size-80 lg:size-88">
                            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 scale-75 sm:scale-[0.91] lg:scale-100">
                                <ActionHub icon={action.icon} color1={grainientColors.color1} color2={grainientColors.color2} satelliteIcons={satelliteIcons} />
                            </div>
                        </div>
                    </StaggerItem>
                </StaggerContainer>
            </PictorCard>
        </Section>
    )
}
