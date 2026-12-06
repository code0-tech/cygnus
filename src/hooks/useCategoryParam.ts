"use client"

import { useCallback, useEffect, useState } from "react"

export const CATEGORY_PARAM = "category"

/** Returns the `category` query value if it is one of `allowed`, otherwise null (= all categories). */
export function readCategoryParam<T extends string>(search: string, allowed: readonly T[]): T | null {
    const value = new URLSearchParams(search).get(CATEGORY_PARAM)
    return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : null
}

/** Sets or removes the `category` query value, keeping path, other params and hash. */
export function withCategoryParam(href: string, value: string | null): string {
    const url = new URL(href)
    if (value) url.searchParams.set(CATEGORY_PARAM, value)
    else url.searchParams.delete(CATEGORY_PARAM)
    return `${url.pathname}${url.search}${url.hash}`
}

function replaceCategoryInUrl(value: string | null) {
    // Next syncs its router with native history calls, so this neither refetches nor re-renders the server page.
    window.history.replaceState(null, "", withCategoryParam(window.location.href, value))
}

/**
 * Category filter state mirrored into `?category=`. `null` means "all categories".
 *
 * The URL is only read after mount instead of via useSearchParams: the list pages are statically rendered (ISR),
 * and useSearchParams would need a Suspense boundary that drops the lists out of the server HTML.
 * The selection replaces the history entry, so the back button leaves the page instead of stepping through filters.
 */
export function useCategoryParam<T extends string>(allowed: readonly T[]): [T | null, (value: T | null) => void] {
    const [category, setCategoryState] = useState<T | null>(null)
    const allowedKey = allowed.join("\n")

    useEffect(() => {
        const fromUrl = readCategoryParam(window.location.search, allowed)
        setCategoryState(fromUrl)
        // Drop unknown values (renamed or removed categories) so the URL matches what is shown.
        if (fromUrl === null && new URLSearchParams(window.location.search).has(CATEGORY_PARAM)) replaceCategoryInUrl(null)
        // allowedKey stands in for `allowed`, whose array identity changes every render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allowedKey])

    const setCategory = useCallback((value: T | null) => {
        setCategoryState(value)
        replaceCategoryInUrl(value)
    }, [])

    return [category, setCategory]
}
