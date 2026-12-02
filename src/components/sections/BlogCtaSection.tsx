import { PICTOR_SECONDARY_SURFACE } from "@/components/ui/Frame"
import { HapticButtonLink } from "@/components/ui/HapticButtonLink"
import { InteractiveGridPattern } from "@/components/ui/InteractiveGridPattern"
import { LogoTile } from "@/components/ui/LogoTile"
import type { BlogCtaLayoutBlock } from "@/lib/cms"
import { getGlowBackground } from "@/lib/glow"
import { localizeHref, type AppLocale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

interface BlogCtaSectionProps {
    content: BlogCtaLayoutBlock
    locale: AppLocale
}

export function BlogCtaSection({ content, locale }: BlogCtaSectionProps) {
    const glowBackground = getGlowBackground(content.glowColors, ["magenta"])

    return (
        <div className={cn(PICTOR_SECONDARY_SURFACE, "relative w-full overflow-hidden rounded-3xl")}>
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
                {/* From md the tile is as tall as the text column, from the heading to the button. */}
                <LogoTile className="md:aspect-square md:h-auto md:w-auto md:self-stretch" />

                <div className="flex max-w-2xl flex-col items-center gap-4 md:items-start">
                    <h2 className="text-balance text-4xl font-extrabold text-white">{content.heading}</h2>
                    {content.subheading && <p className="text-pretty text-lg text-secondary">{content.subheading}</p>}
                    <HapticButtonLink href={localizeHref(content.ctaLink.url, locale)} variant="white" className="mt-2 h-10 px-8!">
                        {content.ctaLink.label}
                    </HapticButtonLink>
                </div>
            </div>
        </div>
    )
}
