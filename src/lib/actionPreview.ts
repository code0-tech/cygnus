interface PreviewAction {
    id: number
    createdAt: string
}

/**
 * Actions for the preview wall: the editor's selection in its order, or the newest actions when nothing is selected.
 * Selected ids that no longer resolve to an action are skipped.
 */
export function selectPreviewActions<T extends PreviewAction>(allActions: T[], selectedIds: number[], maxActions: number): T[] {
    const limit = Math.max(0, Math.floor(maxActions))

    if (selectedIds.length > 0) {
        const actionsById = new Map(allActions.map((action) => [action.id, action]))
        const uniqueIds = [...new Set(selectedIds)]
        return uniqueIds.flatMap((id) => actionsById.get(id) ?? []).slice(0, limit)
    }

    return [...allActions].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, limit)
}

/**
 * Splits the actions into columns of equal length, read row by row so neighbouring tiles differ. When there are too
 * few actions to give every column `minPerColumn` tiles, actions repeat so each column is tall enough to loop.
 */
export function distributeIntoColumns<T>(items: T[], columnCount: number, minPerColumn: number): T[][] {
    if (items.length === 0 || columnCount < 1) return []

    const perColumn = Math.max(minPerColumn, Math.ceil(items.length / columnCount))
    return Array.from({ length: columnCount }, (_, column) => Array.from({ length: perColumn }, (_, row) => items[(row * columnCount + column) % items.length]))
}
