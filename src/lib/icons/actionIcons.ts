import "server-only"

import { createElement } from "react"
import { loadIcon, type IconComponent } from "@/lib/icons/loadIcon"
import { renderIconToSvgMarkup } from "@/lib/icons/svgMarkup"

/**
 * Action modules reference icons in Pictor's `Icon` format (`tabler:bolt`, `simple:github`, `thesvg:github/dark`,
 * `codezero:gls`). Pictor resolves them in the browser by namespace-importing every supported icon library; here the
 * same naming rules are applied on the server, only the referenced icon module is loaded, and the result is shipped
 * as static SVG markup.
 */
export type ActionIconTarget =
    | { library: "tabler"; name: string }
    | { library: "simple"; name: string }
    | { library: "thesvg"; name: string; slug: string; variant?: string }
    | { library: "codezero"; name: string }

const FALLBACK_TARGET: ActionIconTarget = { library: "tabler", name: "IconNote" }
const THESVG_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const THESVG_VARIANT_PATTERN = /^[A-Za-z0-9]+$/
const THESVG_EXPORT_PATTERN = /^[A-Z][A-Za-z0-9]*$/

function capitalize(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1)
}

function pascalCase(value: string): string {
    return value.split(/[\s_-]+/).filter(Boolean).map(capitalize).join("")
}

/** Maps an action icon value to the icon Pictor's `Icon` would render (mirrors `resolveIcon` in Pictor 1.1.x). */
export function resolveActionIconTarget(value: string): ActionIconTarget {
    if (value.startsWith("codezero:")) {
        return { library: "codezero", name: value.replace("codezero:", "").trim().toLowerCase() }
    }

    if (value.startsWith("thesvg:")) {
        const [rawName = "", variant] = value.replace("thesvg:", "").trim().split("/")
        const pascalName = pascalCase(rawName)
        const name = /^[0-9]/.test(pascalName) ? `I${pascalName}` : pascalName
        const slug = rawName.split(/[\s_-]+/).filter(Boolean).join("-").toLowerCase()
        return variant === undefined ? { library: "thesvg", name, slug } : { library: "thesvg", name, slug, variant }
    }

    if (value.startsWith("simple:")) {
        return { library: "simple", name: `Si${capitalize(value.replace("simple:", "").trim())}` }
    }

    const tablerName = value.replace("tabler:", "").trim().replace(/^icon/i, "")
    return { library: "tabler", name: `Icon${pascalCase(tablerName)}` }
}

type IconModuleExports = Record<string, unknown>

function asIconComponent(value: unknown): IconComponent | null {
    return typeof value === "function" || (typeof value === "object" && value !== null && "$$typeof" in value) ? (value as IconComponent) : null
}

async function loadCodeZeroIcon(name: string): Promise<IconComponent | null> {
    const icons: IconModuleExports = await import("@code0-tech/pictor/dist/components/icon/codezero/index.js")
    const exportName = Object.keys(icons).find((key) => key.toLowerCase() === name && key !== "codezero_exports")
    return exportName ? asIconComponent(icons[exportName]) : null
}

async function loadTheSvgIcon(name: string, slug: string): Promise<IconComponent | null> {
    // Export names are the PascalCase form of the file slug, so canonical values resolve with a single module.
    if (THESVG_SLUG_PATTERN.test(slug)) {
        try {
            const iconModule: { default?: unknown } = await import(`@thesvg/react/${slug}`)
            const icon = asIconComponent(iconModule.default)
            if (icon && (icon as { displayName?: string }).displayName === name) return icon
        } catch {
            // Fall through to the library exports for unconventional spellings.
        }
    }

    // Only names that could be an export justify loading the full library.
    if (!THESVG_EXPORT_PATTERN.test(name)) return null

    const icons: IconModuleExports = await import("@thesvg/react")
    return asIconComponent(icons[name])
}

async function loadActionIcon(target: ActionIconTarget): Promise<IconComponent | null> {
    switch (target.library) {
        case "tabler":
            return loadIcon(`tabler:${target.name}`)
        case "simple":
            return loadIcon(`si:${target.name}`)
        case "codezero":
            return loadCodeZeroIcon(target.name)
        case "thesvg":
            return loadTheSvgIcon(target.name, target.slug)
    }
}

function iconProps(target: ActionIconTarget): Record<string, unknown> {
    return target.library === "thesvg" && target.variant && THESVG_VARIANT_PATTERN.test(target.variant) ? { variant: target.variant } : {}
}

async function renderActionIcon(value: string): Promise<string> {
    const target = resolveActionIconTarget(value)

    try {
        const icon = await loadActionIcon(target)
        if (icon) return renderIconToSvgMarkup(createElement(icon, iconProps(target)))
    } catch {
        // Unknown or broken icons fall back like Pictor's `Icon` does.
    }

    const fallback = await loadIcon(`tabler:${FALLBACK_TARGET.name}`)
    return fallback ? renderIconToSvgMarkup(createElement(fallback)) : ""
}

const renderedIcons = new Map<string, Promise<string>>()

/**
 * Static SVG markup for an action icon value, or `undefined` when the action has no icon. Markup is memoized per
 * value for the lifetime of the process; it is derived from icon library data only.
 */
export async function getActionIconSvg(value: string | null | undefined): Promise<string | undefined> {
    if (!value) return undefined

    let markup = renderedIcons.get(value)
    if (!markup) {
        markup = renderActionIcon(value)
        renderedIcons.set(value, markup)
    }

    return (await markup) || undefined
}
