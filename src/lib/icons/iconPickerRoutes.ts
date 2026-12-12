/**
 * Contract between the admin icon picker (client) and its Payload endpoints. Paths are relative to `routes.api`.
 * Client-safe: contains no icon library or server code.
 */
export const ICON_PICKER_SEARCH_PATH = "/icon-picker/search"
export const ICON_PICKER_ICON_PATH = "/icon-picker/icon"

export const ICON_PICKER_MAX_QUERY_LENGTH = 100
export const ICON_PICKER_MAX_PAGE = 200

export interface IconPickerOption {
    label: string
    /** Static SVG markup generated on the server from the icon library. */
    svg: string
    value: string
}

export interface IconPickerSearchResult {
    hasNextPage: boolean
    icons: IconPickerOption[]
    page: number
    totalDocs: number
}
