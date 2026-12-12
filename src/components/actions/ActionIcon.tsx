interface ActionIconProps {
    /** Server-rendered SVG markup from `getActionIconSvg`. */
    svg: string | null | undefined
    size?: number | string
}

/**
 * Renders action icon markup resolved on the server by `getActionIconSvg` (`@/lib/icons/actionIcons`), so no icon
 * library is needed to display it. Hook-free and directive-free: usable from both server and client components, which
 * is why the resolution itself (server-only) stays with the caller. The classes mirror Pictor's `.icon` style.
 */
export function ActionIcon({ svg, size = 24 }: ActionIconProps) {
    if (!svg) return null

    return <span className="inline-block shrink-0 align-middle [&>svg]:block [&>svg]:size-full" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg }} />
}
