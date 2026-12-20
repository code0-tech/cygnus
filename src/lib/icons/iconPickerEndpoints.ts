import { ICON_LIBRARY_PREFIXES, type IconLibraryPrefix } from "@/lib/icons/iconValue"
import { ICON_PICKER_ICON_PATH, ICON_PICKER_MAX_PAGE, ICON_PICKER_MAX_QUERY_LENGTH, ICON_PICKER_SEARCH_PATH } from "@/lib/icons/iconPickerRoutes"

interface IconRequest {
    user: unknown
    searchParams: URLSearchParams
}

interface Endpoint {
    path: string
    method: "get"
    handler: (request: IconRequest) => Promise<Response>
}

const CACHE_HEADERS = { "Cache-Control": "private, max-age=3600" }

function unauthorized(): Response {
    return Response.json({ message: "Unauthorized" }, { status: 401 })
}

function badRequest(message: string): Response {
    return Response.json({ message }, { status: 400 })
}

function isLibrary(value: string): value is IconLibraryPrefix {
    return (ICON_LIBRARY_PREFIXES as readonly string[]).includes(value)
}

const loadIconCatalog = () => import("@/lib/icons/iconCatalog")

const searchEndpoint: Endpoint = {
    path: ICON_PICKER_SEARCH_PATH,
    method: "get",
    handler: async (req: IconRequest) => {
        if (!req.user) return unauthorized()

        const query = req.searchParams.get("q") ?? ""
        const library = req.searchParams.get("library") ?? ""
        const page = Number(req.searchParams.get("page") ?? "1")

        if (query.length > ICON_PICKER_MAX_QUERY_LENGTH) return badRequest("Query is too long.")
        if (library && !isLibrary(library)) return badRequest("Unknown icon library.")
        if (!Number.isInteger(page) || page < 1 || page > ICON_PICKER_MAX_PAGE) return badRequest("Invalid page.")

        const { searchIconPicker } = await loadIconCatalog()
        return Response.json(await searchIconPicker({ library: isLibrary(library) ? library : null, page, query }), { headers: CACHE_HEADERS })
    },
}

const iconEndpoint: Endpoint = {
    path: ICON_PICKER_ICON_PATH,
    method: "get",
    handler: async (req: IconRequest) => {
        if (!req.user) return unauthorized()

        const value = req.searchParams.get("value") ?? ""
        if (!value || value.length > ICON_PICKER_MAX_QUERY_LENGTH) return badRequest("Invalid icon value.")

        const { getIconPickerOption } = await loadIconCatalog()
        const option = await getIconPickerOption(value)

        return option ? Response.json(option, { headers: CACHE_HEADERS }) : Response.json({ message: "Icon not found." }, { status: 404 })
    },
}

/** Authenticated endpoints backing the admin icon picker: paged server-side search and single-icon lookup. */
export const iconPickerEndpoints: Endpoint[] = [searchEndpoint, iconEndpoint]
