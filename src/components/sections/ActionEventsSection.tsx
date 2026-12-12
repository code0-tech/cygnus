import { ActionDefinitionAccordion } from "@/components/actions/ActionDefinitionAccordion"
import { Section } from "@/components/ui/Section"
import type { ExtractedFlowType } from "@/lib/actionExtraction"

interface ActionEventsSectionProps {
    events: ExtractedFlowType[]
    sectionHeading?: string | null
    sectionLayout?: "center" | "left" | null
    sectionDescription?: string | null
    sectionLinkButton?: { label?: string | null; url?: string | null } | null
    settingsLabel?: string | null
    showAllLabel?: string | null
    showLessLabel?: string | null
}

export function ActionEventsSection({ events, sectionHeading, sectionLayout, sectionDescription, sectionLinkButton, settingsLabel, showAllLabel, showLessLabel }: ActionEventsSectionProps) {
    if (!events.length) return null

    return (
        <Section heading={sectionHeading} description={sectionDescription} funnelType={sectionLayout ?? "left"} linkButton={sectionLinkButton} className="w-full" animation={{ preset: "none" }}>
            <ActionDefinitionAccordion items={events} name="action-events" entriesLabel={settingsLabel || "Settings"} showAllLabel={showAllLabel || "Show all"} showLessLabel={showLessLabel || "Show less"} />
        </Section>
    )
}
