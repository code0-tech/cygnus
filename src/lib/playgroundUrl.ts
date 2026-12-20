function selectedMediaType(siblingData: unknown) {
    if (!siblingData || typeof siblingData !== "object") return "image"
    return "mediaType" in siblingData && siblingData.mediaType === "playground" ? "playground" : "image"
}

export function validatePlaygroundUrl(value: string | null | undefined, siblingData?: unknown) {
    if (siblingData !== undefined && selectedMediaType(siblingData) !== "playground") return true

    const url = value?.trim()
    if (!url) return "A playground URL is required."
    if (url.startsWith("/") && !url.startsWith("//")) return true

    try {
        const parsedUrl = new URL(url)
        return parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:" ? true : "The playground URL must use HTTP or HTTPS."
    } catch {
        return "Enter a valid playground URL."
    }
}
