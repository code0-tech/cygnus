function hasHighlightedText(text?: string | null) {
    return Boolean(text && /\*\*.*?\*\*/.test(text))
}

// Headings with a **highlighted** part show it in full white and the rest in white at 50% opacity; plain headings stay full white.
// The 50% is a literal hex color: Tailwind's opacity modifier compiles to color-mix(in oklab, …), which Safari does not render.
export function getHeadingColorClassName(text?: string | null) {
    return hasHighlightedText(text) ? "text-[#ffffff80]" : "text-white"
}

export function FormattedText({ text }: { text: string }) {
    return (
        <>
            {text.split(/(\*\*.*?\*\*)/g).flatMap((part, partIndex) => {
                const highlighted = part.startsWith("**") && part.endsWith("**") && part.length > 4
                const value = highlighted ? part.slice(2, -2) : part

                return value.split(/(\\n|\r\n|\n|\r)/g).map((linePart, lineIndex) => {
                    const key = `${partIndex}-${lineIndex}`

                    if (/^(\\n|\r\n|\n|\r)$/.test(linePart)) {
                        return <br key={key} />
                    }

                    if (!highlighted) return linePart

                    return (
                        <span className="text-white" key={key}>
                            {linePart}
                        </span>
                    )
                })
            })}
        </>
    )
}
