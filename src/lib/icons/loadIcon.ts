import "server-only"

import type { ComponentType, SVGProps } from "react"
import { parseIconValue, type IconLibraryPrefix } from "@/lib/icons/iconValue"

export type IconComponent = ComponentType<Omit<SVGProps<SVGSVGElement>, "ref"> & { size?: number | string; title?: string }>

type IconModule = { default?: unknown }

// One module per icon: only icons that are actually rendered get loaded, instead of evaluating whole libraries.
// `parseIconValue` restricts names to plain identifiers before they reach these specifiers.
const iconModuleLoaders: Record<IconLibraryPrefix, (name: string) => Promise<IconModule>> = {
    tabler: (name) => import(`@tabler/icons-react/dist/esm/icons/${name}.mjs`),
    si: (name) => import(`@icons-pack/react-simple-icons/icons/${name}.mjs`),
}

// A few Tabler exports are aliases without a module of their own (e.g. `IconBoxSeam` re-exports `IconPackage`).
// Those rare values fall back to the library entry point so previously stored values keep rendering.
const libraryExportLoaders: Partial<Record<IconLibraryPrefix, () => Promise<Record<string, unknown>>>> = {
    tabler: () => import("@tabler/icons-react"),
}

const resolvedIcons = new Map<string, Promise<IconComponent | null>>()

function isIconComponent(value: unknown): value is IconComponent {
    return typeof value === "function" || (typeof value === "object" && value !== null && "$$typeof" in value)
}

async function importIcon(library: IconLibraryPrefix, name: string): Promise<IconComponent | null> {
    try {
        const iconModule = await iconModuleLoaders[library](name)
        if (isIconComponent(iconModule.default)) return iconModule.default
    } catch {
        // No module for this name; try the library exports below.
    }

    const loadLibraryExports = libraryExportLoaders[library]
    if (!loadLibraryExports) return null

    try {
        const icon = (await loadLibraryExports())[name]
        return isIconComponent(icon) ? icon : null
    } catch {
        return null
    }
}

/**
 * Resolves a stored CMS icon value such as `tabler:IconCube` to its React component, loading only that icon.
 * Returns `null` for malformed or unknown values. Results are memoized per process; they contain library code only.
 */
export function loadIcon(value: string): Promise<IconComponent | null> {
    const parsed = parseIconValue(value)
    if (!parsed) return Promise.resolve(null)

    let icon = resolvedIcons.get(value)
    if (!icon) {
        icon = importIcon(parsed.library, parsed.name)
        resolvedIcons.set(value, icon)
    }

    return icon
}
