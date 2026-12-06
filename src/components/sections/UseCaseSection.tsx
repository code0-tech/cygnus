import { USE_CASE_MAX_ITEMS } from "@/blocks/UseCaseBlock"
import { Section } from "@/components/ui/Section"
import type { UseCaseLayoutBlock } from "@/lib/cms"
import { getMediaUrl } from "@/lib/media"
import { UseCaseTabs, type UseCaseTabItem } from "./client/UseCaseTabs"

interface UseCaseSectionProps {
    content?: UseCaseLayoutBlock | null
}

type UseCaseItem = NonNullable<UseCaseLayoutBlock["items"]>[number]

function toTabItem(item: UseCaseItem, index: number): UseCaseTabItem {
    const image = typeof item.image === "object" ? item.image : null
    const linkUrl = item.link?.url?.trim()

    return {
        id: item.id ?? `use-case-${index}`,
        title: item.title,
        description: item.description ?? null,
        mediaType: item.mediaType === "playground" ? "playground" : "image",
        playgroundUrl: item.playgroundUrl?.trim() || null,
        imageUrl: getMediaUrl(image?.url) || null,
        imageAlt: image?.alt || item.title,
        link: item.link?.label && linkUrl ? { label: item.link.label, url: linkUrl } : null,
    }
}

export function UseCaseSection({ content }: UseCaseSectionProps) {
    // Capped here as well, for content saved before the admin limit existed.
    const items = content?.items?.filter((item) => Boolean(item.title)).slice(0, USE_CASE_MAX_ITEMS).map(toTabItem) ?? []
    if (items.length === 0) return null

    return (
        <Section heading={content?.sectionHeading} description={content?.sectionDescription} linkButton={content?.sectionLinkButton} funnelType="left" className="gap-12" animation={{ preset: "none" }}>
            <UseCaseTabs items={items} />
        </Section>
    )
}
