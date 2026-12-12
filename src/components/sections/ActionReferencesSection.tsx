import { ActionCard } from "@/components/actions/ActionCard"
import { Reveal } from "@/components/animations/Reveal"
import type { ActionCardItem } from "@/lib/cms"
import type { AppLocale } from "@/lib/i18n"
import { Section } from "@/components/ui/Section"

// Same card reveal as the action list: a 40ms stagger, so a full row of cards settles quickly.
const CARD_STAGGER_STEP = 0.04

interface ActionReferencesSectionProps {
    references: ActionCardItem[]
    locale: AppLocale
    sectionHeading?: string | null
    sectionLayout?: "center" | "left" | null
    sectionDescription?: string | null
    sectionLinkButton?: { label?: string | null; url?: string | null } | null
}

export function ActionReferencesSection({ references, locale, sectionHeading, sectionLayout, sectionDescription, sectionLinkButton }: ActionReferencesSectionProps) {
    if (!references.length) return null

    return (
        <Section heading={sectionHeading} description={sectionDescription} funnelType={sectionLayout ?? "left"} linkButton={sectionLinkButton} className="w-full" animation={{ preset: "none" }}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {references.map((reference, index) => (
                    <Reveal key={reference.id} i={index} step={CARD_STAGGER_STEP}>
                        <ActionCard action={reference} locale={locale} />
                    </Reveal>
                ))}
            </div>
        </Section>
    )
}
