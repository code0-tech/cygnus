import { GraphMarkdownBlock } from "@/components/blog/GraphMarkdownBlock"
import { PlaygroundMarkdownBlock } from "@/components/blog/PlaygroundMarkdownBlock"
import { TriggerMarkdownBlock } from "@/components/blog/TriggerMarkdownBlock"
import { resolveRichTextMedia, RichText, type Renderers } from "@code0-tech/cygnus-cms/render"
import { createElement } from "react"
import { getCmsClient } from "@/lib/cms.config"
import type { Media } from "@/lib/contentTypes"
import type { AppLocale } from "@/lib/i18n"
import type { TocHeading } from "./TableOfContents"

type Document = Record<string, unknown>
interface MarkdownContentProps {
    content?: Document | null
    locale: AppLocale
    headings?: TocHeading[]
}

const htmlClassName = [
    "[&_h1]:mb-4 [&_h1]:mt-12 [&_h1]:text-4xl [&_h1]:font-semibold [&_h1]:leading-tight [&_h1:first-child]:mt-0 [&_h1]:tracking-normal",
    "[&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:leading-tight [&_h2:first-child]:mt-0 [&_h2]:tracking-normal",
    "[&_h3]:mb-2 [&_h3]:mt-8 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:leading-snug [&_h3:first-child]:mt-0 [&_h3]:tracking-normal",
    "[&_h4]:mb-2 [&_h4]:mt-7 [&_h4]:text-lg [&_h4]:font-semibold [&_h4]:leading-snug [&_h4:first-child]:mt-0 [&_h4]:tracking-normal",
    "[&_p]:mb-4 [&_p]:text-secondary [&_p]:leading-6",
    "[&_strong]:font-semibold [&_strong]:tracking-wide [&_strong]:text-white [&_b]:font-semibold",
    "[&_ul]:mb-4 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-6",
    "[&_ol]:mb-4 [&_ol]:mt-2 [&_ol]:list-decimal [&_ol]:pl-6",
    "[&_li]:text-secondary [&_li]:mb-2",
    "[&_li::marker]:text-tertiary",
    "[&_pre]:my-8 [&_pre]:overflow-x-auto [&_pre]:rounded-2xl [&_pre]:border [&_pre]:border-white/10 [&_pre]:bg-black/30 [&_pre]:p-4",
    "[&_code]:font-mono [&_code]:text-sm [&_code]:text-white",
    "[&_img]:my-8 [&_img]:rounded-2xl [&_img]:border [&_img]:border-white/5",
    "[&_a]:relative [&_a]:inline-block [&_a]:text-brand! [&_a]:no-underline [&_a]:transition-colors [&_a]:after:pointer-events-none [&_a]:after:absolute [&_a]:after:bottom-0 [&_a]:after:left-0 [&_a]:after:h-px [&_a]:after:w-full [&_a]:after:origin-left [&_a]:after:scale-x-0 [&_a]:after:bg-current [&_a]:after:transition-transform [&_a]:after:duration-(--dur-fast) [&_a]:after:ease-out-expo [&_a:hover]:after:scale-x-100",
].join(" ")

const customBlocks = { graph: GraphMarkdownBlock, trigger: TriggerMarkdownBlock, playground: PlaygroundMarkdownBlock }

function customBlock(kind: string, value: unknown, title?: unknown) {
    if (!Object.hasOwn(customBlocks, kind) || typeof value !== "string") return null
    const Component = customBlocks[kind as keyof typeof customBlocks]
    return <Component source={value} title={typeof title === "string" ? title : undefined} />
}

const renderBlock: Renderers[string] = (node) => customBlock(node.fields?.blockType, node.fields?.source, node.fields?.blockName)

export async function MarkdownContent({ content, locale, headings = [] }: MarkdownContentProps) {
    if (!content) return null
    const media = await resolveRichTextMedia<Media>(content, locale, async (query) => (await getCmsClient()).find(query))
    let headingIndex = 0
    const renderers: Renderers = {
        graph: renderBlock,
        trigger: renderBlock,
        playground: renderBlock,
        heading: (node, children) => {
            const tag = typeof node.tag === "string" && /^h[1-6]$/.test(node.tag) ? node.tag : "h2"
            const heading = headings[headingIndex++]
            return createElement(tag, heading ? { id: heading.id, className: "scroll-mt-32" } : {}, children)
        },
        code: (node, children) => {
            const language = node.fields?.language ?? node.language
            const source = node.fields?.code ?? node.code
            if (typeof language === "string" && Object.hasOwn(customBlocks, language) && typeof source === "string") return customBlock(language, source)
            return (
                <pre>
                    <code>{typeof source === "string" ? source : children}</code>
                </pre>
            )
        },
        upload: (node) => {
            const item = media.get(node.value?.id ?? node.value)
            if (!item?.mimeType?.startsWith("image/") || !item.url?.startsWith("/cygnus/")) return null
            return <img loading="lazy" src={item.url} alt={item.alt} width={item.width ?? undefined} height={item.height ?? undefined} />
        },
    }
    return (
        <div className={htmlClassName}>
            <RichText value={content} renderers={renderers} />
        </div>
    )
}
