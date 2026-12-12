const WORDS_PER_MINUTE = 200

/** Counts the words in all text nodes of a Lexical rich text value (root or any nested node). */
function countLexicalWords(node: unknown): number {
    if (!node || typeof node !== "object") return 0

    let words = 0

    if ("text" in node && typeof node.text === "string") {
        words += node.text.split(/\s+/).filter(Boolean).length
    }

    if ("root" in node) words += countLexicalWords(node.root)

    if ("children" in node && Array.isArray(node.children)) {
        for (const child of node.children) words += countLexicalWords(child)
    }

    return words
}

/** Estimated reading time in whole minutes, at least one minute. */
export function getReadingTimeMinutes(content: unknown): number {
    return Math.max(1, Math.ceil(countLexicalWords(content) / WORDS_PER_MINUTE))
}

/**
 * Stores the reading time of the content being written, so lists can show it without loading the content.
 * Writes that don't touch the content keep the stored value.
 */
export function withReadingTime<T extends { content?: unknown; readingTimeMinutes?: number | null }>(data: T): T & { readingTimeMinutes?: number | null } {
    if (data.content === undefined) return data
    return { ...data, readingTimeMinutes: getReadingTimeMinutes(data.content) }
}
