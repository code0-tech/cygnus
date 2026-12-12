/**
 * Weighted icon search used by the admin icon picker. The ranking matches the previous client-side picker: every query
 * token has to match some field (exact > prefix > substring), the label weighs more than the export name and the
 * stored value, and a whole-phrase match adds a bonus. Ties keep catalog order.
 */
export interface SearchableIcon {
    label: string
    name: string
    value: string
}

interface SearchField {
    tokens: string[]
    value: string
    weight: number
}

export interface IndexedSearchIcon<TIcon extends SearchableIcon = SearchableIcon> {
    icon: TIcon
    fields: SearchField[]
}

/** Splits camelCase, digits and separators into lowercase tokens: `si:SiGithub` → `["si", "si", "github"]`. */
export function tokenizeSearchValue(value: string): string[] {
    const tokenized = value
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
        .replace(/[^a-zA-Z0-9]+/g, " ")
        .trim()
        .toLowerCase()

    return tokenized ? tokenized.split(/\s+/) : []
}

function createField(value: string, weight: number): SearchField[] {
    const tokens = tokenizeSearchValue(value)
    return tokens.length === 0 ? [] : [{ tokens, value: tokens.join(" "), weight }]
}

/** Pre-tokenizes an icon once so repeated searches only compare strings. */
export function indexSearchIcon<TIcon extends SearchableIcon>(icon: TIcon): IndexedSearchIcon<TIcon> {
    return { icon, fields: [...createField(icon.label, 8), ...createField(icon.name, 7), ...createField(icon.value, 6)] }
}

function scoreToken(field: SearchField, queryToken: string): number {
    let best = 0
    for (const token of field.tokens) {
        if (token === queryToken) return 40 * field.weight
        if (token.startsWith(queryToken)) best = Math.max(best, 28)
        else if (token.includes(queryToken)) best = Math.max(best, 12)
    }
    return best * field.weight
}

function scorePhrase(field: SearchField, phrase: string): number {
    if (field.value === phrase) return 120 * field.weight
    if (field.value.startsWith(phrase)) return 72 * field.weight
    if (field.value.includes(phrase)) return 36 * field.weight
    return 0
}

/** Scores an indexed icon against a query; `0` means it does not match. */
function scoreSearchIcon(indexed: IndexedSearchIcon, queryTokens: string[]): number {
    if (indexed.fields.length === 0) return 0

    let score = 0
    for (const queryToken of queryTokens) {
        const tokenScore = Math.max(...indexed.fields.map((field) => scoreToken(field, queryToken)))
        if (tokenScore === 0) return 0
        score += tokenScore
    }

    const phrase = queryTokens.join(" ")
    return score + Math.max(...indexed.fields.map((field) => scorePhrase(field, phrase)))
}

/** Returns matching icons, best first. An empty query returns all icons in catalog order. */
export function searchIndexedIcons<TIcon extends SearchableIcon>(icons: IndexedSearchIcon<TIcon>[], query: string): TIcon[] {
    const queryTokens = tokenizeSearchValue(query)
    if (queryTokens.length === 0) return icons.map(({ icon }) => icon)

    return icons
        .map((indexed, index) => ({ icon: indexed.icon, index, score: scoreSearchIcon(indexed, queryTokens) }))
        .filter(({ score }) => score > 0)
        .sort((left, right) => right.score - left.score || left.index - right.index)
        .map(({ icon }) => icon)
}
