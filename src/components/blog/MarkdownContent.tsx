import { GraphMarkdownBlock } from "@/components/blog/GraphMarkdownBlock"
import { PlaygroundMarkdownBlock } from "@/components/blog/PlaygroundMarkdownBlock"
import { TriggerMarkdownBlock } from "@/components/blog/TriggerMarkdownBlock"
import { Article } from "@code0-tech/cygnus-cms/render"
import { cms } from "@/lib/cms.config"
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

export async function MarkdownContent({ content, locale, headings = [] }: MarkdownContentProps) {
    if (!content) return null
    const article = await Article({
        value: content,
        locale,
        headings,
        headingClassName: "scroll-mt-32",
        blocks: customBlocks,
        load: ({ where }) => cms.collection("media").find({ locale, where }),
    })
    return <div className={htmlClassName}>{article}</div>
}
