import { PreviewSection } from "@code0-tech/cygnus-cms/preview"
import { previewing } from "@/lib/cms.config"
import { BrandSection } from "@/components/sections/BrandSection"
import { BlogCtaSection } from "@/components/sections/BlogCtaSection"
import { BlogPreviewSection } from "@/components/sections/BlogPreviewSection"
import { BorderSection } from "@/components/sections/BorderSection"
import { CardRowSection } from "@/components/sections/CardRowSection"
import { CTAImageSection } from "@/components/sections/CTAImageSection"
import { CtaSection } from "@/components/sections/CtaSection"
import { FaqSection } from "@/components/sections/FaqSection"
import { HeroSection } from "@/components/sections/HeroSection"
import { InstallSection } from "@/components/sections/InstallSection"
import { ListFeatureSection } from "@/components/sections/ListFeatureSection"
import { getIcon } from "@/components/ui/IconRenderer"
import { OffsetCardsSection } from "@/components/sections/OffsetCardsSection"
import { RoadmapSection } from "@/components/sections/RoadmapSection"
import { ScrollCardSection } from "@/components/sections/ScrollCardSection"
import { SwipeCardSection } from "@/components/sections/SwipeCardSection"
import type { AppLocale } from "@/lib/i18n"
import type { Page } from "@code0-tech/cygnus-cms/types"
import React, { type ReactNode } from "react"
import { StandaloneCardSection } from "../sections/StandaloneCardSection"
import { VideoSection } from "../sections/VideoSection"
import { WideHeroSection } from "../sections/WideHeroSection"
import { StatsSection } from "../sections/StatsSection"
import { FlowExampleSection } from "../sections/FlowExampleSection"
import { ActionHeroSection } from "../sections/ActionHeroSection"
import { ActionFunctionsSection } from "../sections/ActionFunctionsSection"
import { ActionEventsSection } from "../sections/ActionEventsSection"
import { ActionReferencesSection } from "../sections/ActionReferencesSection"
import { ActionListSection } from "../sections/ActionListSection"
import { SubscriptionConfiguratorSection } from "../sections/SubscriptionConfiguratorSection"
import { PricingSection } from "../sections/PricingSection"
import { SmallPricingSection } from "../sections/SmallPricingSection"
import { ContactSection } from "../sections/ContactSection"
import { CompareApplicationSection } from "../sections/CompareApplicationSection"
import { UseCaseSection } from "../sections/UseCaseSection"
import { ActionPreviewSection } from "../sections/ActionPreviewSection"
import {
    getGlobal,
    type ActionCardItem,
    type ActionDetailItem,
    type PaginatedActionsResult,
    type SubscriptionConfigData,
    type SubscriptionConfiguratorBlockData,
} from "@/lib/cms"
import { DEFAULT_LOCALE } from "@/lib/i18n"
import { getCraterCheckoutPackages } from "@/lib/subscription/checkoutPackages.server"
import type { SubscriptionPriceCatalog } from "@/lib/subscription/prices"
import { getCraterSubscriptionPrices } from "@/lib/subscription/prices.server"
import type { CheckoutPackages } from "@/lib/subscription/usagePackages"

type PageBlock = NonNullable<Page["layout"]>[number]

interface PageBlocksRendererProps {
    blocks?: PageBlock[] | null
    actions?: ActionCardItem[]
    paginatedActions?: PaginatedActionsResult
    cardRowChildren?: ReactNode
    ctaFloating?: boolean
    locale?: AppLocale
    action?: ActionDetailItem
    blogPostImageTransitionIds?: number[]
}

interface SubscriptionBlockData {
    subscriptionConfig?: SubscriptionConfigData | null
    subscriptionPrices?: SubscriptionPriceCatalog | null
    checkoutPackages?: CheckoutPackages | null
}

type PageBlockRenderOptions = Pick<PageBlocksRendererProps, "actions" | "paginatedActions" | "cardRowChildren" | "ctaFloating" | "locale" | "action"> &
    SubscriptionBlockData & { blogPreviewImageTransition?: boolean }
type BlockRenderer = (block: PageBlock, options: PageBlockRenderOptions) => ReactNode

const pageBlockRenderers: Partial<Record<PageBlock["blockType"], BlockRenderer>> = {
    hero: (block) => <HeroSection content={block as Extract<PageBlock, { blockType: "hero" }>} />,
    blogPreview: (block, options) => (
        <BlogPreviewSection
            content={block as Extract<PageBlock, { blockType: "blogPreview" }>}
            locale={options.locale}
            imageTransition={options.blogPreviewImageTransition}
        />
    ),
    blogCta: (block, options) => <BlogCtaSection content={block as Extract<PageBlock, { blockType: "blogCta" }>} locale={options.locale ?? "en"} />,
    border: (block) => <BorderSection content={block as Extract<PageBlock, { blockType: "border" }>} />,
    brand: (block) => <BrandSection content={block as Extract<PageBlock, { blockType: "brand" }>} />,
    offsetCards: (block) => <OffsetCardsSection content={block as Extract<PageBlock, { blockType: "offsetCards" }>} />,
    cardRow: (block, options) => (
        <CardRowSection content={block as Extract<PageBlock, { blockType: "cardRow" }>}>{options.cardRowChildren}</CardRowSection>
    ),
    faq: (block) => <FaqSection content={block as Extract<PageBlock, { blockType: "faq" }>} />,
    cta: (block, options) => <CtaSection content={block as Extract<PageBlock, { blockType: "cta" }>} floatingCta={options.ctaFloating} />,
    ctaImage: (block) => <CTAImageSection content={block as Extract<PageBlock, { blockType: "ctaImage" }>} />,
    install: (block) => <InstallSection content={block as Extract<PageBlock, { blockType: "install" }>} />,
    roadmap: (block) => <RoadmapSection content={block as Extract<PageBlock, { blockType: "roadmap" }>} />,
    scrollCards: (block) => <ScrollCardSection content={block as Extract<PageBlock, { blockType: "scrollCards" }>} />,
    swipeCards: (block) => <SwipeCardSection content={block as Extract<PageBlock, { blockType: "swipeCards" }>} />,
    standaloneCard: (block) => <StandaloneCardSection content={block as Extract<PageBlock, { blockType: "standaloneCard" }>} />,
    video: (block) => <VideoSection content={block as Extract<PageBlock, { blockType: "video" }>} />,
    widehero: (block) => <WideHeroSection content={block as Extract<PageBlock, { blockType: "widehero" }>} />,
    listFeature: (block) => {
        const content = block as Extract<PageBlock, { blockType: "listFeature" }>
        return (
            <ListFeatureSection
                content={content}
                icons={content.features?.map((feature, index) => getIcon(feature.icon, 16, feature.id ?? index)) ?? []}
            />
        )
    },
    stats: (block) => <StatsSection content={block as Extract<PageBlock, { blockType: "stats" }>} />,
    flowExample: (block) => <FlowExampleSection content={block as Extract<PageBlock, { blockType: "flowExample" }>} />,
    actionHero: (block, options) =>
        options.action ? (
            <ActionHeroSection
                action={options.action}
                locale={options.locale ?? "en"}
                content={block as Extract<PageBlock, { blockType: "actionHero" }>}
            />
        ) : null,
    actionFunctions: (block, options) => {
        if (!options.action) return null
        const content = block as Extract<PageBlock, { blockType: "actionFunctions" }>
        return (
            <ActionFunctionsSection
                functionDefinitions={options.action.functions}
                sectionHeading={content.sectionHeading}
                sectionLayout={content.sectionLayout}
                sectionDescription={content.sectionDescription}
                sectionLinkButton={content.sectionLinkButton}
                parametersLabel={content.parametersLabel}
                showAllLabel={content.showAllLabel}
                showLessLabel={content.showLessLabel}
            />
        )
    },
    actionEvents: (block, options) => {
        if (!options.action) return null
        const content = block as Extract<PageBlock, { blockType: "actionEvents" }>
        return (
            <ActionEventsSection
                events={options.action.events}
                sectionHeading={content.sectionHeading}
                sectionLayout={content.sectionLayout}
                sectionDescription={content.sectionDescription}
                sectionLinkButton={content.sectionLinkButton}
                settingsLabel={content.settingsLabel}
                showAllLabel={content.showAllLabel}
                showLessLabel={content.showLessLabel}
            />
        )
    },
    actionReferences: (block, options) => {
        const references = options.action?.references ?? []
        if (references.length === 0) return null

        const content = block as Extract<PageBlock, { blockType: "actionReferences" }>
        return (
            <ActionReferencesSection
                references={references}
                locale={options.locale ?? "en"}
                sectionHeading={content.sectionHeading}
                sectionLayout={content.sectionLayout}
                sectionDescription={content.sectionDescription}
                sectionLinkButton={content.sectionLinkButton}
            />
        )
    },
    actionList: (block, options) => (
        <ActionListSection
            initialResult={
                options.paginatedActions ?? { actions: options.actions ?? [], hasNextPage: false, nextPage: null, totalDocs: options.actions?.length ?? 0 }
            }
            locale={options.locale ?? "en"}
            content={block as Extract<PageBlock, { blockType: "actionList" }>}
        />
    ),
    subscriptionConfigurator: (block, options) => {
        const config = options.subscriptionConfig
        const subscriptionPrices = options.subscriptionPrices
        if (!config || !subscriptionPrices) return null

        const content = block as Extract<PageBlock, { blockType: "subscriptionConfigurator" }>
        const blockContent: SubscriptionConfiguratorBlockData = {
            pageIntro: {
                heading: content.pageIntro?.heading?.trim() || "",
                description: content.pageIntro?.description?.trim() || "",
            },
            selectionDefaults: content.selectionDefaults,
        }
        const checkoutPackages = options.checkoutPackages
        if (!checkoutPackages) return null
        return (
            <SubscriptionConfiguratorSection
                locale={options.locale ?? "en"}
                content={{ ...config, ...blockContent }}
                subscriptionPrices={subscriptionPrices}
                checkoutPackages={checkoutPackages}
            />
        )
    },
    pricing: (block, options) => {
        const config = options.subscriptionConfig
        const subscriptionPrices = options.subscriptionPrices
        const checkoutPackages = options.checkoutPackages
        if (!config || !subscriptionPrices || !checkoutPackages) return null

        return (
            <PricingSection
                content={block as Extract<PageBlock, { blockType: "pricing" }>}
                locale={options.locale ?? "en"}
                subscriptionConfig={config}
                subscriptionPrices={subscriptionPrices}
                checkoutPackages={checkoutPackages}
            />
        )
    },
    smallPricing: (block, options) => {
        const config = options.subscriptionConfig
        const subscriptionPrices = options.subscriptionPrices
        const checkoutPackages = options.checkoutPackages
        if (!config || !subscriptionPrices || !checkoutPackages) return null

        return (
            <SmallPricingSection
                content={block as Extract<PageBlock, { blockType: "smallPricing" }>}
                locale={options.locale ?? "en"}
                subscriptionConfig={config}
                subscriptionPrices={subscriptionPrices}
                checkoutPackages={checkoutPackages}
            />
        )
    },
    contact: (block, options) => <ContactSection content={block as Extract<PageBlock, { blockType: "contact" }>} locale={options.locale ?? "en"} />,
    compareApplication: (block) => <CompareApplicationSection content={block as Extract<PageBlock, { blockType: "compareApplication" }>} />,
    useCase: (block) => <UseCaseSection content={block as Extract<PageBlock, { blockType: "useCase" }>} />,
    actionPreview: (block, options) => (
        <ActionPreviewSection content={block as Extract<PageBlock, { blockType: "actionPreview" }>} locale={options.locale ?? DEFAULT_LOCALE} />
    ),
}

function renderPageBlock(block: PageBlock, options: PageBlockRenderOptions) {
    const renderer = pageBlockRenderers[block.blockType]
    return renderer ? renderer(block, options) : null
}

// Blocks that price subscriptions need the subscription config and the Crater catalogue, so any page can place them.
const SUBSCRIPTION_BLOCK_TYPES = new Set<PageBlock["blockType"]>(["subscriptionConfigurator", "pricing", "smallPricing"])

async function loadSubscriptionBlockData(blocks: PageBlock[] | null | undefined, locale: AppLocale): Promise<SubscriptionBlockData> {
    if (!blocks?.some((block) => SUBSCRIPTION_BLOCK_TYPES.has(block.blockType))) return {}

    const [subscriptionConfig, subscriptionPrices, checkoutPackages] = await Promise.all([
        getGlobal("subscriptionConfig", locale),
        getCraterSubscriptionPrices(),
        getCraterCheckoutPackages(),
    ])
    return { subscriptionConfig, subscriptionPrices, checkoutPackages }
}

// Blocks that belong to the section above them, such as a logo strip under the hero, sit closer to it.
const TIGHT_SPACING_BLOCK_TYPES = new Set<PageBlock["blockType"]>(["brand"])

function getBlogPreviewPostId(block: PageBlock): number | null {
    if (block.blockType !== "blogPreview" || !block.blog) return null
    return typeof block.blog === "object" ? block.blog.id : block.blog
}

export async function PageBlocks({
    blocks,
    actions,
    paginatedActions,
    cardRowChildren,
    ctaFloating = false,
    locale,
    action,
    blogPostImageTransitionIds = [],
}: PageBlocksRendererProps) {
    const { subscriptionConfig, subscriptionPrices, checkoutPackages } = await loadSubscriptionBlockData(blocks, locale ?? DEFAULT_LOCALE)
    // Only the first preview of a post that is not already named on this page gets the shared image transition.
    const namedBlogPostIds = new Set(blogPostImageTransitionIds)
    const preview = await previewing()
    const renderableBlocks =
        blocks?.flatMap((block) => {
            const blogPreviewPostId = getBlogPreviewPostId(block)
            const blogPreviewImageTransition = blogPreviewPostId !== null && !namedBlogPostIds.has(blogPreviewPostId)
            if (blogPreviewImageTransition) namedBlogPostIds.add(blogPreviewPostId)

            const element = renderPageBlock(block, {
                actions,
                paginatedActions,
                cardRowChildren,
                ctaFloating,
                locale,
                action,
                subscriptionConfig,
                subscriptionPrices,
                checkoutPackages,
                blogPreviewImageTransition,
            })
            return element ? [{ block, element }] : []
        }) ?? []

    return (
        <>
            {renderableBlocks.map(({ block, element }, index) => (
                <React.Fragment key={block.id ?? index}>
                    {index > 0 && <div className={TIGHT_SPACING_BLOCK_TYPES.has(block.blockType) ? "h-16" : "h-32"} aria-hidden="true" />}
                    {preview ? <PreviewSection index={blocks?.indexOf(block)}>{element}</PreviewSection> : element}
                </React.Fragment>
            ))}
        </>
    )
}
