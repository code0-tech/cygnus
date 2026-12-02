import { StaggerContainer, StaggerItem } from "@/components/animations/Stagger"
import { PICTOR_SECONDARY_SURFACE } from "@/components/ui/Frame"
import { HapticButtonLink } from "@/components/ui/HapticButtonLink"
import { InteractiveGridPattern } from "@/components/ui/InteractiveGridPattern"
import { LogoTile } from "@/components/ui/LogoTile"
import { Section } from "@/components/ui/Section"
import type { CtaLayoutBlock } from "@/lib/cms"
import { cn } from "@/lib/utils"
import { FloatingCtaDock } from "./client/FloatingCtaDock"

interface CtaSectionProps {
    content?: CtaLayoutBlock | null
    floatingCta?: boolean
}

type GlowColor = NonNullable<CtaLayoutBlock["glowColors"]>[number]

const DEFAULT_GLOW_COLORS: GlowColor[] = ["pink"]

function toCssColor(glowColor: GlowColor) {
    return glowColor === "neutral" ? "white" : `var(--bg-${glowColor})`
}

/** One color fills the glow; several blend into a gradient from left to right. */
function getGlowBackground(glowColors: GlowColor[] | null | undefined) {
    const colors = (glowColors?.length ? glowColors : DEFAULT_GLOW_COLORS).map(toCssColor)
    return colors.length === 1 ? colors[0] : `linear-gradient(90deg, ${colors.join(", ")})`
}

// Fades the glow out from the center so the colors stay a soft light behind the content.
const GLOW_MASK = "radial-gradient(circle at center, black, transparent 70%)"

export function CtaSection({ content, floatingCta = false }: CtaSectionProps) {
    if (!content) return null

    const glowBackground = getGlowBackground(content.glowColors)
    // Floating over page content the button needs a fully opaque background to stay readable.
    const floatingCtaClassName = "bg-white! hover:scale-105"

    return (
        <Section showFunnel={false} animation={{ preset: floatingCta ? "none" : "fade-in" }}>
            <div className={cn(PICTOR_SECONDARY_SURFACE, "relative w-full overflow-hidden rounded-3xl")}>
                <InteractiveGridPattern className="rounded-3xl mask-[radial-gradient(600px_circle_at_center,white,transparent)]" width={40} height={40} squares={[35, 15]} />

                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-[0.32]"
                    style={{ background: glowBackground, maskImage: GLOW_MASK, WebkitMaskImage: GLOW_MASK }}
                />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgb(255_255_255/0.1),transparent_36%)]" />

                <StaggerContainer className="relative z-20 flex w-full flex-col items-center justify-center gap-4 px-6 py-12 text-center sm:px-10" delayChildren={0.06} staggerChildren={0.12} disabled={floatingCta}>
                    <StaggerItem>
                        <LogoTile />
                    </StaggerItem>

                    <StaggerItem as="h2" className="text-balance text-4xl font-extrabold text-white">
                        {content.heading}
                    </StaggerItem>

                    <StaggerItem as="p" className="max-w-2xl text-pretty text-lg text-secondary">
                        {content.subheading}
                    </StaggerItem>

                    <StaggerItem className="mt-2">
                        <FloatingCtaDock floating={floatingCta}>
                            <HapticButtonLink
                                href={content.ctaLink.url}
                                variant="white"
                                className={cn(
                                    "h-10 px-8! whitespace-nowrap transition-all duration-300",
                                    floatingCta && floatingCtaClassName,
                                    floatingCta && "group-data-[docked=true]/floating-cta:shadow-none group-data-[docked=false]/floating-cta:shadow-[0_0_60px_20px_rgba(0,0,0,0.75)]"
                                )}
                            >
                                {content.ctaLink.label}
                            </HapticButtonLink>
                        </FloatingCtaDock>
                    </StaggerItem>
                </StaggerContainer>
            </div>
        </Section>
    )
}
