import type { CSSProperties, Key, ReactNode } from "react"
import { DEFAULT_ICON_VALUE, normalizeIconValue } from "@/lib/icons/iconValue"
import { loadIcon } from "@/lib/icons/loadIcon"

type IconRendererProps = {
    size?: number
    value: string | null | undefined
}

const ICON_CLASS_NAME = "inline-flex size-(--icon-size) shrink-0 [&>svg]:size-full"

/** Server component that renders a CMS icon value, falling back to the default icon for unknown values. */
async function IconRenderer({ size = 24, value }: IconRendererProps): Promise<ReactNode> {
    const normalizedValue = normalizeIconValue(value)
    const Icon = (await loadIcon(normalizedValue)) ?? (normalizedValue === DEFAULT_ICON_VALUE ? null : await loadIcon(DEFAULT_ICON_VALUE))

    if (!Icon) return null

    const iconSizeStyle = { "--icon-size": `${size}px` } as CSSProperties

    return (
        <span aria-hidden className={ICON_CLASS_NAME} style={iconSizeStyle}>
            {/* An empty title suppresses the brand-name tooltip Simple Icons renders by default. */}
            <Icon aria-hidden focusable="false" size={size} title="" />
        </span>
    )
}

export function getIcon(icon: string | null | undefined, size = 24, key?: Key): ReactNode {
    return <IconRenderer key={key} size={size} value={icon} />
}
