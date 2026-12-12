import { ICON_PICKER_ICON_PATH, ICON_PICKER_SEARCH_PATH, type IconPickerOption, type IconPickerSearchResult } from "@/lib/icons/iconPickerRoutes"

// Options seen in this admin session (search results and lookups), so previews of selected icons render instantly.
const knownOptions = new Map<string, IconPickerOption>()

export function getKnownIconOption(value: string): IconPickerOption | undefined {
    return knownOptions.get(value)
}

function rememberIconOptions(options: IconPickerOption[]) {
    for (const option of options) knownOptions.set(option.value, option)
}

async function getJson<T>(url: string, signal: AbortSignal): Promise<T | null> {
    const response = await fetch(url, { credentials: "same-origin", signal })
    if (response.status === 404) return null
    if (!response.ok) throw new Error(`Icon picker request failed with status ${response.status}`)
    return (await response.json()) as T
}

export async function fetchIconOption(api: string, value: string, signal: AbortSignal): Promise<IconPickerOption | null> {
    const option = await getJson<IconPickerOption>(`${api}${ICON_PICKER_ICON_PATH}?${new URLSearchParams({ value })}`, signal)
    if (option) rememberIconOptions([option])
    return option
}

export async function searchIconOptions(api: string, { library, page, query }: { library: string; page: number; query: string }, signal: AbortSignal): Promise<IconPickerSearchResult> {
    const params = new URLSearchParams({ page: String(page), q: query })
    if (library) params.set("library", library)

    const result = await getJson<IconPickerSearchResult>(`${api}${ICON_PICKER_SEARCH_PATH}?${params}`, signal)
    if (!result) throw new Error("Icon search endpoint not found")

    rememberIconOptions(result.icons)
    return result
}
