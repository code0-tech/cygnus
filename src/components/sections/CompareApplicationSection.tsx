import { FadeInView, PopIn } from "@/components/animations/PopIn"
import { Reveal } from "@/components/animations/Reveal"
import { PictorCard } from "@/components/ui/PictorCard"
import { HapticButtonLink } from "@/components/ui/HapticButtonLink"
import { Section } from "@/components/ui/Section"
import type { CompareApplicationLayoutBlock } from "@/lib/cms"
import { getMediaObject, getMediaUrl } from "@/lib/media"
import { BUILD_UP_HIGHLIGHT_DURATION, BUILD_UP_ROW_HOVER, getBuildUpTimeline } from "@/lib/tableBuildUp"
import { cn } from "@/lib/utils"
import type { Media } from "@code0-tech/cygnus-cms/types"
import { IconCheck, IconChevronRight, IconX } from "@tabler/icons-react"
import Image from "next/image"
import { Fragment } from "react"

interface CompareApplicationSectionProps {
    content?: CompareApplicationLayoutBlock | null
}

export function CompareApplicationSection({ content }: CompareApplicationSectionProps) {
    const apps = content?.apps?.filter((app) => Boolean(app.name)) ?? []
    const button = content?.buttons?.[0]
    const showIcon = content?.showIcon !== false
    if (!content || apps.length === 0) return null
    const highlightedAppIndex = apps.findIndex((app) => app.highlighted)
    const highlightedColumnWidth = 68 / apps.length

    const categories = Array.from(new Set(apps.flatMap((app) => app.features?.map((feature) => feature.category).filter((category): category is string => Boolean(category)) ?? [])))
    const comparisonRows = categories.map((category) => {
        const titles = Array.from(
            new Set(
                apps.flatMap(
                    (app) =>
                        app.features
                            ?.filter((feature) => feature.category === category)
                            .map((feature) => feature.title)
                            .filter((title): title is string => Boolean(title)) ?? []
                )
            )
        )
        return {
            category,
            rows: titles.map((title) => ({
                title,
                statuses: apps.map((app) => app.features?.find((feature) => feature.category === category && feature.title === title)?.status ?? "unavailable"),
            })),
        }
    })

    // Header, each category and feature row, footer.
    const rowCount = 2 + comparisonRows.reduce((sum, category) => sum + 1 + category.rows.length, 0)
    const timeline = getBuildUpTimeline(rowCount)
    let rowIndex = 0
    const nextRow = () => timeline.row(rowIndex++)

    type App = (typeof apps)[number]
    type FeatureStatus = (typeof comparisonRows)[number]["rows"][number]["statuses"][number]
    const renderLogo = (app: App) => {
        const logo = getMediaObject<Media>(app.logo)
        const logoUrl = getMediaUrl(logo?.url)
        return (
            <div className={cn("relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl", app.highlighted ? "bg-white text-primary" : "bg-white/[0.05] text-secondary")}>
                {logoUrl ? <Image src={logoUrl} alt={logo?.alt || app.name} fill sizes="40px" className="object-contain p-2" /> : <span className="text-xs font-semibold">{app.logoFallback}</span>}
            </div>
        )
    }
    const renderStatus = (status: FeatureStatus, markDelay?: number) => (
        <>
            {status === "included" && showIcon && (
                <PopIn delay={markDelay} className="inline-flex align-middle">
                    <IconCheck aria-hidden="true" size={17} className="text-brand" />
                </PopIn>
            )}
            {status === "partial" && <span className="text-secondary">{content.partialLabel}</span>}
            {status === "unavailable" && showIcon && (
                <PopIn delay={markDelay} className="inline-flex align-middle">
                    <IconX aria-hidden="true" size={16} className="text-tertiary" />
                </PopIn>
            )}
        </>
    )
    const renderAction = (app: App, index: number, className?: string) =>
        index === 0 && button ? (
            <HapticButtonLink href={button.url} variant="white" className={cn("whitespace-nowrap px-4! py-2!", className)}>
                {button.label}
            </HapticButtonLink>
        ) : app.comparisonUrl && app.comparisonLinkLabel ? (
            <HapticButtonLink href={app.comparisonUrl} variant="brand" className={cn("whitespace-nowrap text-sm!", className)}>
                <span className="inline-flex items-center gap-1">
                    {app.comparisonLinkLabel.replace(/\s*\u203a$/u, "")}
                    <IconChevronRight size={14} aria-hidden="true" />
                </span>
            </HapticButtonLink>
        ) : null

    return (
        <Section heading={content.sectionHeading} funnelType={content.sectionLayout ?? "center"} animation={{ preset: "none" }}>
            <div className="hidden w-full lg:block">
                <PictorCard className="relative w-full overflow-hidden p-0!">
                    {/* overflow-y-hidden: rows rise in from 8px below; a y axis that turned auto would flash a scrollbar. */}
                    <div className="overflow-x-auto overflow-y-hidden rounded-[inherit]">
                        <div className="relative min-w-225">
                            {highlightedAppIndex >= 0 && (
                                <FadeInView
                                    delay={timeline.highlightDelay}
                                    duration={BUILD_UP_HIGHLIGHT_DURATION}
                                    className="pointer-events-none absolute inset-y-0 z-0 bg-white/5"
                                    style={{
                                        left: `calc(32% + ${highlightedAppIndex * highlightedColumnWidth}%)`,
                                        width: `${highlightedColumnWidth}%`,
                                    }}
                                />
                            )}
                            <table className="relative z-10 w-full table-fixed border-separate border-spacing-0 text-left">
                                <colgroup>
                                    <col className="w-[32%]" />
                                    {apps.map((app) => (
                                        <col key={app.id ?? app.name} />
                                    ))}
                                </colgroup>
                                <thead>
                                    <Reveal as="tr" blur={false} {...nextRow()}>
                                        <th scope="col" className="border-b border-white/10 px-6 py-6 align-bottom text-sm font-normal text-secondary">
                                            {content.featureColumnLabel}
                                        </th>
                                        {apps.map((app) => (
                                            <th key={app.id ?? app.name} scope="col" className="border-b border-white/10 px-4 py-6 text-center">
                                                <div className="mx-auto flex flex-col items-center gap-2">
                                                    {renderLogo(app)}
                                                    <span className="text-sm font-semibold text-white">{app.name}</span>
                                                </div>
                                            </th>
                                        ))}
                                    </Reveal>
                                </thead>
                                <tbody>
                                    {comparisonRows.map((category, categoryIndex) => (
                                        <Fragment key={`category-${category.category}`}>
                                            <Reveal as="tr" blur={false} {...nextRow()}>
                                                <th scope="rowgroup" className="px-6 pt-5 pb-2 text-sm font-semibold text-white">
                                                    {category.category}
                                                </th>
                                                {apps.map((app) => (
                                                    <td key={app.id ?? app.name} className="pt-5 pb-2" />
                                                ))}
                                            </Reveal>
                                            {category.rows.map((row, indexInCategory) => {
                                                const rowMotion = nextRow()
                                                const markDelay = timeline.markDelay(rowMotion.i)
                                                return (
                                                    <Reveal
                                                        as="tr"
                                                        key={`${category.category}-${row.title}`}
                                                        blur={false}
                                                        {...rowMotion}
                                                        className={cn(
                                                            BUILD_UP_ROW_HOVER,
                                                            indexInCategory === category.rows.length - 1 && categoryIndex < comparisonRows.length - 1 && "border-b border-white/[0.07]"
                                                        )}
                                                    >
                                                        <th scope="row" className="px-6 py-3 text-sm font-normal text-secondary">
                                                            {row.title}
                                                        </th>
                                                        {row.statuses.map((status, index) => {
                                                            const app = apps[index]
                                                            return (
                                                                <td key={app.id ?? app.name} className="px-4 py-3 text-center text-sm">
                                                                    {renderStatus(status, markDelay)}
                                                                </td>
                                                            )
                                                        })}
                                                    </Reveal>
                                                )
                                            })}
                                        </Fragment>
                                    ))}
                                    <Reveal as="tr" blur={false} {...nextRow()}>
                                        <th scope="row" className="border-t border-white/[0.07] px-6 py-4 text-xs font-normal text-tertiary">
                                            {content.detailedComparisonsLabel}
                                        </th>
                                        {apps.map((app, index) => (
                                            <td key={app.id ?? app.name} className="border-t border-white/[0.07] px-4 py-3 text-center">
                                                {renderAction(app, index)}
                                            </td>
                                        ))}
                                    </Reveal>
                                </tbody>
                            </table>
                            {content.footnote && <p className="relative z-10 px-4 py-3 text-xs text-tertiary">{content.footnote}</p>}
                        </div>
                    </div>
                </PictorCard>
            </div>

            {/* Below lg the table would need horizontal scrolling: each app becomes a card with its own feature list. */}
            <div className="flex w-full flex-col gap-4 lg:hidden">
                <div className="grid gap-4 md:grid-cols-2">
                    {apps.map((app, appIndex) => {
                        const action = renderAction(app, appIndex, "w-full")
                        return (
                            <Reveal key={app.id ?? app.name} blur={false} i={appIndex} className="min-w-0">
                                <PictorCard className={cn("h-full p-5!", app.highlighted && "bg-white/[0.06]!")}>
                                    <div className="relative z-10 flex h-full flex-col">
                                        <div className="flex items-center gap-3">
                                            {renderLogo(app)}
                                            <h3 className="text-lg font-semibold text-white">{app.name}</h3>
                                        </div>
                                        <div className="mt-5 flex flex-col gap-5 border-t border-white/10 pt-5">
                                            {comparisonRows.map((category) => (
                                                <div key={category.category}>
                                                    <h4 className="text-sm font-semibold text-white">{category.category}</h4>
                                                    <dl className="mt-2 flex flex-col">
                                                        {category.rows.map((row) => (
                                                            <div key={row.title} className="flex items-center justify-between gap-4 py-2 text-sm">
                                                                <dt className="min-w-0 text-secondary">{row.title}</dt>
                                                                <dd className="shrink-0 text-right">{renderStatus(row.statuses[appIndex])}</dd>
                                                            </div>
                                                        ))}
                                                    </dl>
                                                </div>
                                            ))}
                                        </div>
                                        {action && <div className="mt-auto pt-5">{action}</div>}
                                    </div>
                                </PictorCard>
                            </Reveal>
                        )
                    })}
                </div>
                {content.footnote && <p className="text-xs text-tertiary">{content.footnote}</p>}
            </div>
        </Section>
    )
}
