import { ActionPreviewWall, type ActionPreviewTileData } from "@/components/sections/client/ActionPreviewWall"
import { ActionPreviewSpotlight } from "@/components/sections/client/ActionPreviewSpotlight"
import { ActionPreviewTilted } from "@/components/sections/client/ActionPreviewTilted"
import { Section } from "@/components/ui/Section"
import { selectPreviewActions } from "@/lib/actionPreview"
import { getActions, type ActionPreviewLayoutBlock } from "@/lib/cms"
import type { AppLocale } from "@/lib/i18n"

interface ActionPreviewSectionProps {
    content?: ActionPreviewLayoutBlock | null
    locale: AppLocale
}

const DEFAULT_MAX_ACTIONS = 12

export async function ActionPreviewSection({ content, locale }: ActionPreviewSectionProps) {
    if (!content) return null

    const selectedIds = content.actions?.map((action) => (typeof action === "number" ? action : action.id)) ?? []
    const actions = selectPreviewActions(await getActions(locale), selectedIds, content.maxActions ?? DEFAULT_MAX_ACTIONS)

    if (actions.length === 0) return null

    // Only what a tile renders goes to the client, not the module media or the resolved references.
    const tiles: ActionPreviewTileData[] = actions.map(({ id, slug, title, shortDescription, icon, brandColor1, brandColor2 }) => ({
        id,
        slug,
        title,
        description: shortDescription,
        icon,
        brandColor: brandColor1,
        brandColor2,
    }))

    return (
        <Section
            heading={content.sectionHeading?.trim()}
            description={content.sectionDescription?.trim()}
            linkButton={content.sectionLinkButton}
            funnelType="split"
            splitReverse={content.sectionLayout === "actionsLeft"}
            splitCentered
            animation={{ preset: "none" }}
        >
            {content.display === "tilted" ? (
                <ActionPreviewTilted actions={tiles} locale={locale} />
            ) : content.display === "spotlight" ? (
                <ActionPreviewSpotlight
                    actions={tiles}
                    locale={locale}
                    viewActionLabel={content.viewActionLabel?.trim() || "View action"}
                    allActionsLabel={content.allActionsLabel?.trim() || "All actions"}
                />
            ) : (
                <ActionPreviewWall actions={tiles} locale={locale} />
            )}
        </Section>
    )
}
