import { Section } from "@/components/ui/Section"
import type { FaqLayoutBlock } from "@/lib/cms"
import { FaqList } from "./client/FaqList"

interface FaqSectionProps {
    content?: FaqLayoutBlock | null
}

export function FaqSection({ content }: FaqSectionProps) {
    if (!content || !content.items) return
    const items = content.items.filter((item): item is typeof item & { question: string; answer: string } => Boolean(item.question && item.answer))

    return (
        <Section heading={content.sectionHeading?.trim()} description={content.sectionDescription?.trim()} linkButton={content.sectionLinkButton} funnelType="split">
            <FaqList items={items} />
        </Section>
    )
}
