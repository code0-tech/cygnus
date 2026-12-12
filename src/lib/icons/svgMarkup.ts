import { Fragment, isValidElement, type ReactElement, type ReactNode } from "react"

// SVG attributes React accepts in camelCase that must also stay camelCase in markup.
const CAMEL_CASE_ATTRIBUTES = new Set([
    "attributeName", "baseFrequency", "clipPathUnits", "diffuseConstant", "edgeMode", "filterUnits", "gradientTransform", "gradientUnits",
    "kernelMatrix", "lengthAdjust", "markerHeight", "markerUnits", "markerWidth", "maskContentUnits", "maskUnits", "numOctaves", "pathLength",
    "patternContentUnits", "patternTransform", "patternUnits", "preserveAspectRatio", "primitiveUnits", "refX", "refY", "spreadMethod",
    "startOffset", "stdDeviation", "surfaceScale", "tableValues", "textLength", "viewBox", "xChannelSelector", "yChannelSelector",
])
const NAMESPACED_ATTRIBUTES: Record<string, string> = { className: "class", xlinkHref: "xlink:href", xmlnsXlink: "xmlns:xlink", xmlSpace: "xml:space" }
const SKIPPED_PROPS = new Set(["children", "dangerouslySetInnerHTML", "key", "ref"])
const MAX_DEPTH = 64

type ElementProps = Record<string, unknown> & { children?: ReactNode }
type ForwardRefLike = { $$typeof: symbol; render: (props: ElementProps, ref: null) => ReactNode }

function escapeText(value: string): string {
    return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
}

function escapeAttribute(value: string): string {
    return escapeText(value).replaceAll('"', "&quot;")
}

function toAttributeName(prop: string): string {
    if (NAMESPACED_ATTRIBUTES[prop]) return NAMESPACED_ATTRIBUTES[prop]
    if (CAMEL_CASE_ATTRIBUTES.has(prop) || prop.startsWith("aria-") || prop.startsWith("data-")) return prop
    return prop.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)
}

function styleToString(style: Record<string, unknown>): string {
    return Object.entries(style)
        .filter(([, value]) => typeof value === "string" || typeof value === "number")
        .map(([property, value]) => `${property.startsWith("--") ? property : property.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)}:${value}`)
        .join(";")
}

function serializeAttributes(props: ElementProps): string {
    let attributes = ""
    for (const [prop, value] of Object.entries(props)) {
        if (SKIPPED_PROPS.has(prop) || value === null || value === undefined || value === false || typeof value === "function") continue
        if (prop === "style" && typeof value === "object") {
            const style = styleToString(value as Record<string, unknown>)
            if (style) attributes += ` style="${escapeAttribute(style)}"`
            continue
        }
        if (typeof value === "object" || typeof value === "symbol") continue
        attributes += ` ${toAttributeName(prop)}="${escapeAttribute(String(value))}"`
    }
    return attributes
}

function isForwardRef(type: unknown): type is ForwardRefLike {
    return typeof type === "object" && type !== null && "render" in type && typeof (type as ForwardRefLike).render === "function"
}

function serializeNode(node: ReactNode, depth: number): string {
    if (depth > MAX_DEPTH) throw new Error("Icon element tree is too deep")
    if (node === null || node === undefined || typeof node === "boolean") return ""
    if (typeof node === "string" || typeof node === "number" || typeof node === "bigint") return escapeText(String(node))
    if (Array.isArray(node)) return node.map((child) => serializeNode(child, depth + 1)).join("")
    if (!isValidElement(node)) return ""

    const { type, props } = node as ReactElement<ElementProps>
    if (type === Fragment) return serializeNode(props.children, depth + 1)
    if (typeof type === "function") return serializeNode((type as (props: ElementProps) => ReactNode)(props), depth + 1)
    if (isForwardRef(type)) return serializeNode(type.render(props, null), depth + 1)
    if (typeof type !== "string") return ""

    return `<${type}${serializeAttributes(props)}>${serializeNode(props.children, depth + 1)}</${type}>`
}

/**
 * Renders a hook-free icon element (function, `forwardRef` or host components only) to static SVG markup. Used instead
 * of `react-dom/server`, which is unavailable in Server Components.
 */
export function renderIconToSvgMarkup(element: ReactElement): string {
    return serializeNode(element, 0)
}
