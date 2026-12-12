import "server-only"

import { createElement } from "react"
import { indexSearchIcon, searchIndexedIcons, type IndexedSearchIcon } from "@/lib/icons/iconSearch"
import { ICON_LIBRARY_PREFIXES, parseIconValue, type IconLibraryPrefix } from "@/lib/icons/iconValue"
import { loadIcon, type IconComponent } from "@/lib/icons/loadIcon"
import type { IconPickerOption, IconPickerSearchResult } from "@/lib/icons/iconPickerRoutes"
import { renderIconToSvgMarkup } from "@/lib/icons/svgMarkup"

export const ICON_PICKER_PAGE_SIZE = 60

interface CatalogIcon {
    label: string
    library: IconLibraryPrefix
    name: string
    value: string
}

const libraryExportLoaders: Record<IconLibraryPrefix, () => Promise<Record<string, unknown>>> = {
    tabler: () => import("@tabler/icons-react"),
    si: () => import("@icons-pack/react-simple-icons"),
}

function isIconComponent(value: unknown): value is IconComponent {
    return typeof value === "object" && value !== null && "render" in value
}

/** Label shown in the picker, as before: Tabler display names without `Icon` (`tabler:Cube`), Simple Icons export names (`si:SiGithub`). */
function getIconLabel(library: IconLibraryPrefix, name: string, icon: IconComponent): string {
    const displayName = (icon as { displayName?: unknown }).displayName
    const label = typeof displayName === "string" ? displayName : name
    return library === "tabler" ? `${library}:${label.replace(/^Icon/, "")}` : `${library}:${label}`
}

let catalogIndex: Promise<IndexedSearchIcon<CatalogIcon>[]> | undefined

async function buildCatalogIndex(): Promise<IndexedSearchIcon<CatalogIcon>[]> {
    const libraries = await Promise.all(ICON_LIBRARY_PREFIXES.map(async (library) => [library, await libraryExportLoaders[library]()] as const))

    return libraries.flatMap(([library, exports]) =>
        Object.entries(exports).flatMap(([name, icon]) => {
            const value = `${library}:${name}`
            // Skips non-icon exports such as Simple Icons' `*Hex` colors and Tabler's helpers.
            if (!parseIconValue(value) || !isIconComponent(icon)) return []
            return [indexSearchIcon({ label: getIconLabel(library, name, icon), library, name, value })]
        }),
    )
}

/**
 * Search index over every selectable icon (labels and values only, no markup). Built on the first picker search, so
 * neither the Payload config nor frontend requests ever evaluate the icon libraries for it.
 */
function getCatalogIndex(): Promise<IndexedSearchIcon<CatalogIcon>[]> {
    if (!catalogIndex) {
        catalogIndex = buildCatalogIndex()
        catalogIndex.catch(() => {
            catalogIndex = undefined
        })
    }

    return catalogIndex
}

const iconSvgs = new Map<string, Promise<string | null>>()

/** SVG markup for a stored icon value, loading only that icon. Memoized per value. */
function getIconSvg(value: string): Promise<string | null> {
    let svg = iconSvgs.get(value)
    if (!svg) {
        svg = loadIcon(value).then((icon) => (icon ? renderIconToSvgMarkup(createElement(icon)) : null))
        iconSvgs.set(value, svg)
    }

    return svg
}

/** Searches the picker catalog, optionally within one library, returning one page of options with their markup. */
export async function searchIconPicker({ library, page, query }: { library: IconLibraryPrefix | null; page: number; query: string }): Promise<IconPickerSearchResult> {
    const index = await getCatalogIndex()
    const scoped = library ? index.filter(({ icon }) => icon.library === library) : index
    const matches = searchIndexedIcons(scoped, query)
    const start = (page - 1) * ICON_PICKER_PAGE_SIZE

    const icons = await Promise.all(
        matches.slice(start, start + ICON_PICKER_PAGE_SIZE).map(async ({ label, value }) => ({ label, svg: (await getIconSvg(value)) ?? "", value })),
    )

    return { hasNextPage: start + ICON_PICKER_PAGE_SIZE < matches.length, icons, page, totalDocs: matches.length }
}

/** Resolves a single stored value for the field preview without building the search index. */
export async function getIconPickerOption(value: string): Promise<IconPickerOption | null> {
    const parsed = parseIconValue(value)
    if (!parsed) return null

    const icon = await loadIcon(value)
    const svg = await getIconSvg(value)
    if (!icon || !svg) return null

    return { label: getIconLabel(parsed.library, parsed.name, icon), svg, value }
}
