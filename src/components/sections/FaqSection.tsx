import { FormattedText, hasHighlightedText } from "@/components/ui/FormattedText"
import { Section } from "@/components/ui/Section"
import { SectionLinkButton } from "@/components/ui/SectionLinkButton"
import type { FaqLayoutBlock } from "@/lib/cms"
import { cn } from "@/lib/utils"
import { FaqList } from "./client/FaqList"

interface FaqSectionProps {
    content?: FaqLayoutBlock | null
}

export function FaqSection({ content }: FaqSectionProps) {
    if (!content || !content.items) return
    const items = content.items.filter((item): item is typeof item & { question: string; answer: string } => Boolean(item.question && item.answer))
    const heading = content.sectionHeading?.trim()
    const description = content.sectionDescription?.trim()
    const linkUrl = content.sectionLinkButton?.url?.trim()
    const linkLabel = content.sectionLinkButton?.label?.trim()

    return (
        <Section showFunnel={false}>
            <div className="grid w-full min-w-0 gap-10 lg:grid-cols-5 lg:gap-16">
                {(heading || description || (linkUrl && linkLabel)) && (
                    <div className="flex min-w-0 flex-col items-start gap-6 text-left lg:col-span-2">
                        {heading && (
                            <h2 className={cn("text-4xl font-semibold leading-tight lg:text-5xl", hasHighlightedText(heading) ? "text-secondary" : "text-white")}>
                                <FormattedText text={heading} />
                            </h2>
                        )}
                        {description && (
                            <p className="text-lg text-secondary">
                                <FormattedText text={description} />
                            </p>
                        )}
                        {linkUrl && linkLabel && (
                            <div>
                                <SectionLinkButton label={linkLabel} url={linkUrl} />
                            </div>
                        )}
                    </div>
                )}
                <div className="min-w-0 lg:col-span-3">
                    <FaqList items={items} />
                </div>
            </div>
        </Section>
    )
}
