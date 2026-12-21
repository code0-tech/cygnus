import { StaggerContainer, StaggerItem } from "@/components/animations/Stagger"
import { LogoMarquee } from "@/components/ui/LogoMarquee"
import { Section } from "@/components/ui/Section"
import type { BrandLayoutBlock } from "@/lib/cms"
import type { Media } from "@code0-tech/cygnus-cms/types"

interface BrandSectionProps {
    content?: BrandLayoutBlock | null
}

export function BrandSection({ content }: BrandSectionProps) {
    if (!content || !content.logos) return

    const logoItems = content.logos.flatMap((item) => {
        const logo = item.logo as Media
        if (!logo?.url) return []

        return [
            {
                id: String(item.id ?? logo.id ?? logo.url),
                logo,
            },
        ]
    })

    return (
        <Section showFunnel={false} animation={{ preset: "none" }}>
            <StaggerContainer className="flex w-full flex-col items-center justify-center gap-8 lg:flex-row">
                <StaggerItem as="p" className="w-full text-center text-secondary lg:w-1/3 lg:shrink-0 lg:text-left">
                    {content.description}
                </StaggerItem>
                <StaggerItem className="w-full min-w-0 lg:flex-1">
                    <LogoMarquee items={logoItems} />
                </StaggerItem>
            </StaggerContainer>
        </Section>
    )
}
