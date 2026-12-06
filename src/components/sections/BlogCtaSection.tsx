import { RevealHeadline } from "@/components/animations/RevealHeadline"
import { HapticButtonLink } from "@/components/ui/HapticButtonLink"
import { InteractiveGridPattern } from "@/components/ui/InteractiveGridPattern"
import { LogoTile } from "@/components/ui/LogoTile"
import type { BlogCtaLayoutBlock } from "@/lib/cms"
import { getGlowBackground } from "@/lib/glow"
import { localizeHref, type AppLocale } from "@/lib/i18n"
import { PictorCard } from "@/components/ui/PictorCard"

interface BlogCtaSectionProps {
    content: BlogCtaLayoutBlock
    locale: AppLocale
}

export function BlogCtaSection({ content, locale }: BlogCtaSectionProps) {
    const glowBackground = getGlowBackground(content.glowColors, ["magenta"])

    return (
        <PictorCard className="w-full overflow-hidden rounded-3xl! p-0!">
            <InteractiveGridPattern className="rounded-3xl opacity-60 mask-[radial-gradient(600px_circle_at_center,white,transparent)]" width={40} height={40} squares={[35, 15]} />

            {/* The glow sits behind the logo: above the text on small screens, to its left from md. */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.32] mask-[radial-gradient(circle_at_50%_22%,black,transparent_34%)] md:mask-[radial-gradient(circle_at_20%_50%,black,transparent_38%)]"
                style={{ background: glowBackground }}
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgb(255_255_255/0.14),transparent_24%),radial-gradient(circle_at_50%_18%,rgb(255_255_255/0.08),transparent_20%)] md:bg-[radial-gradient(circle_at_top,rgb(255_255_255/0.14),transparent_32%),radial-gradient(circle_at_78%_48%,rgb(255_255_255/0.08),transparent_28%)]"
            />

            <div className="relative z-20 mx-auto flex w-full max-w-4xl flex-col items-center gap-8 px-6 py-10 text-center sm:px-10 sm:py-12 md:flex-row md:text-left">
                {/* Fixed size: sizing the tile from the stretched row height (aspect-square + self-stretch) made it grow with
                    the text height and push the text column out of the clipped card. */}
                <LogoTile className="md:size-40" />

                <div className="flex min-w-0 max-w-2xl flex-col items-center gap-4 md:items-start">
                    <RevealHeadline as="h2" text={content.heading} className="typo-card-title text-balance text-white" />
                    {content.subheading && <p className="typo-body text-pretty text-secondary">{content.subheading}</p>}
                    <HapticButtonLink href={localizeHref(content.ctaLink.url, locale)} variant="white" className="mt-2 h-10 px-8!">
                        {content.ctaLink.label}
                    </HapticButtonLink>
                </div>
            </div>
        </PictorCard>
    )
}
