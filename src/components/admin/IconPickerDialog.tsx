"use client"

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react"
import { searchIconOptions } from "@/components/admin/iconPickerApi"
import { IconLabel, IconPreview } from "@/components/admin/IconPickerParts"
import { ICON_LIBRARY_PREFIXES } from "@/lib/icons/iconValue"
import type { IconPickerOption } from "@/lib/icons/iconPickerRoutes"

const SEARCH_DEBOUNCE_MS = 150

interface IconPickerDialogProps {
    api: string
    noResultsLabel: string
    onClear: () => void
    onClose: () => void
    onSelect: (value: string) => void
    placeholder: string
    value: string | null | undefined
}

type Results = {
    hasNextPage: boolean
    icons: IconPickerOption[]
    page: number
    status: "error" | "loading" | "ready"
    totalDocs: number
}

const INITIAL_RESULTS: Results = { hasNextPage: false, icons: [], page: 0, status: "loading", totalDocs: 0 }

function useDebouncedValue<T>(value: T, delay: number): T {
    const [debounced, setDebounced] = useState(value)

    useEffect(() => {
        const timeout = window.setTimeout(() => setDebounced(value), delay)
        return () => window.clearTimeout(timeout)
    }, [delay, value])

    return debounced
}

function isAbortError(error: unknown) {
    return error instanceof DOMException && error.name === "AbortError"
}

/**
 * Modal icon search. Searching, ranking and paging happen on the server, so only the visible page of icons is ever
 * transferred. Uses a native `<dialog>` for the focus trap, Escape handling and backdrop.
 */
export function IconPickerDialog({ api, noResultsLabel, onClear, onClose, onSelect, placeholder, value }: IconPickerDialogProps) {
    const titleId = useId()
    const dialogRef = useRef<HTMLDialogElement>(null)
    const listRef = useRef<HTMLDivElement>(null)
    const optionRefs = useRef<(HTMLButtonElement | null)[]>([])
    const loadMoreRequest = useRef<AbortController | null>(null)

    const [query, setQuery] = useState("")
    const [library, setLibrary] = useState("")
    const [reloadToken, setReloadToken] = useState(0)
    const [results, setResults] = useState<Results>(INITIAL_RESULTS)
    const [isLoadingMore, setIsLoadingMore] = useState(false)
    const [activeIndex, setActiveIndex] = useState(0)
    const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS)
    const searchKey = `${library}|${debouncedQuery}`
    const currentSearchKey = useRef(searchKey)
    currentSearchKey.current = searchKey

    useEffect(() => {
        const dialog = dialogRef.current
        dialog?.showModal()
        return () => dialog?.close()
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        loadMoreRequest.current?.abort()
        setIsLoadingMore(false)
        setResults((previous) => ({ ...previous, status: "loading" }))

        searchIconOptions(api, { library, page: 1, query: debouncedQuery }, controller.signal).then(
            (result) => {
                setResults({ ...result, status: "ready" })
                setActiveIndex(Math.max(0, result.icons.findIndex((icon) => icon.value === value)))
            },
            (error: unknown) => {
                if (!isAbortError(error)) setResults({ ...INITIAL_RESULTS, status: "error" })
            },
        )

        return () => controller.abort()
        // `value` only picks the initially focused option; a new selection closes the dialog anyway.
    }, [api, debouncedQuery, library, reloadToken])

    const loadMore = useCallback(() => {
        if (isLoadingMore || !results.hasNextPage) return

        const requestKey = searchKey
        const controller = new AbortController()
        loadMoreRequest.current = controller
        setIsLoadingMore(true)

        searchIconOptions(api, { library, page: results.page + 1, query: debouncedQuery }, controller.signal)
            .then((result) => {
                if (currentSearchKey.current !== requestKey) return
                setResults((previous) => ({ ...result, icons: [...previous.icons, ...result.icons], status: "ready" }))
            })
            .catch((error: unknown) => {
                if (!isAbortError(error)) setResults((previous) => ({ ...previous, status: "error" }))
            })
            .finally(() => {
                if (loadMoreRequest.current === controller) setIsLoadingMore(false)
            })
    }, [api, debouncedQuery, isLoadingMore, library, results.hasNextPage, results.page, searchKey])

    const focusOption = (index: number) => {
        const bounded = Math.min(Math.max(index, 0), results.icons.length - 1)
        setActiveIndex(bounded)
        optionRefs.current[bounded]?.focus()
    }

    const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const list = listRef.current
        const columns = list ? getComputedStyle(list).gridTemplateColumns.split(" ").filter(Boolean).length || 1 : 1
        const moves: Record<string, number> = { ArrowDown: columns, ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns }

        if (event.key in moves) focusOption(activeIndex + moves[event.key])
        else if (event.key === "Home") focusOption(0)
        else if (event.key === "End") focusOption(results.icons.length - 1)
        else return

        event.preventDefault()
    }

    const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
        // The dialog has no padding, so only clicks on the backdrop target the element itself.
        if (event.target === event.currentTarget) onClose()
    }

    const statusText =
        results.status === "loading"
            ? "Loading icons…"
            : results.status === "error"
              ? "Icons could not be loaded."
              : results.totalDocs === 0
                ? noResultsLabel
                : `${results.totalDocs} ${results.totalDocs === 1 ? "icon" : "icons"}`

    return (
        <dialog
            aria-labelledby={titleId}
            className="icon-picker__dialog"
            onCancel={(event) => {
                event.preventDefault()
                onClose()
            }}
            onClick={handleBackdropClick}
            ref={dialogRef}
        >
            <div className="icon-picker__dialog-body">
                <div className="icon-picker__dialog-header">
                    <h3 className="icon-picker__dialog-title" id={titleId}>
                        Select icon
                    </h3>
                    <button aria-label="Close icon picker" className="icon-picker__button" onClick={onClose} type="button">
                        Close
                    </button>
                </div>

                <input
                    aria-label="Search icons"
                    autoFocus
                    className="icon-picker__search"
                    maxLength={100}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === "ArrowDown" && results.icons.length > 0) {
                            event.preventDefault()
                            focusOption(activeIndex)
                        }
                    }}
                    placeholder={placeholder}
                    type="search"
                    value={query}
                />

                <div aria-label="Filter icons by library" className="icon-picker__library-filter" role="group">
                    {["", ...ICON_LIBRARY_PREFIXES].map((option) => (
                        <button aria-pressed={library === option} className="icon-picker__button" key={option || "all"} onClick={() => setLibrary(option)} type="button">
                            {option || "All"}
                        </button>
                    ))}
                </div>

                <p aria-live="polite" className="icon-picker__status">
                    {statusText}
                    {results.status === "error" && (
                        <button className="icon-picker__button" onClick={() => setReloadToken((token) => token + 1)} type="button">
                            Retry
                        </button>
                    )}
                </p>

                <div aria-busy={results.status === "loading"} className="icon-picker__results">
                    {results.icons.length > 0 && (
                        <div aria-label="Icon options" className="icon-picker__grid" onKeyDown={handleListKeyDown} ref={listRef} role="listbox">
                            {results.icons.map((icon, index) => (
                                <button
                                    aria-selected={icon.value === value}
                                    className="icon-picker__option"
                                    key={icon.value}
                                    onClick={() => onSelect(icon.value)}
                                    onFocus={() => setActiveIndex(index)}
                                    ref={(element) => {
                                        optionRefs.current[index] = element
                                    }}
                                    role="option"
                                    tabIndex={index === activeIndex ? 0 : -1}
                                    title={icon.label}
                                    type="button"
                                >
                                    <IconPreview svg={icon.svg} />
                                    <span className="icon-picker__option-label">
                                        <IconLabel label={icon.label} />
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                    {results.hasNextPage && results.status === "ready" && (
                        <button className="icon-picker__button icon-picker__load-more" disabled={isLoadingMore} onClick={loadMore} type="button">
                            {isLoadingMore ? "Loading…" : "Load more"}
                        </button>
                    )}
                </div>

                {value && (
                    <button className="icon-picker__button icon-picker__clear-selection" onClick={onClear} type="button">
                        Clear selection
                    </button>
                )}
            </div>
        </dialog>
    )
}
