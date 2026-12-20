import { MarkdownContent } from "@/components/blog/MarkdownContent"
import { LandingContainer } from "@/components/ui/LandingContainer"
import { createLandingMetadata, getPageLocale, type LocalePageParams } from "@/lib/appRoute"
import { getLandingPage } from "@/lib/cms"
import { findPageBlock } from "@/lib/pageBlocks"
import { notFound } from "next/navigation"

export const generateMetadata = createLandingMetadata("features")

export default async function FeaturesPage({ params }: { params: LocalePageParams }) {
    const locale = await getPageLocale(params)
    const page = await getLandingPage("features", locale)
    if (!page) notFound()
    const markdownBlock = findPageBlock(page, "markdown")

    return (
        <LandingContainer className="pt-32">
                <div className="md:w-[50vw] mx-auto">
                    <MarkdownContent locale={locale} content={markdownBlock?.content} />
                </div>
        </LandingContainer>
    )
}
