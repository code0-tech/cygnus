/** SVG markup produced by the icon picker endpoints from the icon libraries on the server. */
export function IconPreview({ svg }: { svg: string }) {
    return <span aria-hidden className="icon-picker__preview" dangerouslySetInnerHTML={{ __html: svg }} />
}

/** Renders `tabler:Cube` with a muted library prefix. */
export function IconLabel({ label }: { label: string }) {
    const separatorIndex = label.indexOf(":")
    if (separatorIndex <= 0) return <>{label}</>

    return (
        <>
            <span className="icon-picker__prefix">{label.slice(0, separatorIndex + 1)}</span>
            {label.slice(separatorIndex + 1)}
        </>
    )
}
