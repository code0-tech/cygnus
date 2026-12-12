/**
 * Shared format of icon values stored by the CMS icon picker: `<library>:<ExportName>`, e.g. `tabler:IconCube` or
 * `si:SiGithub`. This module is free of icon-library imports so both the admin picker and the frontend renderer can
 * depend on it without pulling a library into their bundles.
 */
export const DEFAULT_ICON_VALUE = "tabler:IconCube"

export const ICON_LIBRARY_PREFIXES = ["tabler", "si"] as const
export type IconLibraryPrefix = (typeof ICON_LIBRARY_PREFIXES)[number]

export interface ParsedIconValue {
    library: IconLibraryPrefix
    name: string
}

// Export names are used to build module specifiers, so only plain identifiers of the expected shape are accepted.
const ICON_NAME_PATTERNS: Record<IconLibraryPrefix, RegExp> = {
    tabler: /^Icon[A-Za-z0-9]+$/,
    si: /^Si[A-Za-z0-9]+$/,
}

function isIconLibraryPrefix(value: string): value is IconLibraryPrefix {
    return (ICON_LIBRARY_PREFIXES as readonly string[]).includes(value)
}

/** Trims a stored icon value and substitutes the default icon when it is empty. */
export function normalizeIconValue(value: string | null | undefined): string {
    return value?.trim() || DEFAULT_ICON_VALUE
}

/** Parses a stored icon value, returning `null` for unknown libraries or malformed export names. */
export function parseIconValue(value: string): ParsedIconValue | null {
    const separatorIndex = value.indexOf(":")
    if (separatorIndex <= 0) return null

    const library = value.slice(0, separatorIndex)
    const name = value.slice(separatorIndex + 1)

    if (!isIconLibraryPrefix(library) || !ICON_NAME_PATTERNS[library].test(name)) return null

    return { library, name }
}
