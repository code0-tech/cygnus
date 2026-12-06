import { FadeInView, PopIn } from "@/components/animations/PopIn"
import { Reveal } from "@/components/animations/Reveal"
import { PictorCard } from "@/components/ui/PictorCard"
import { HapticButtonLink } from "@/components/ui/HapticButtonLink"
import { Section } from "@/components/ui/Section"
import type { CompareApplicationLayoutBlock } from "@/lib/cms"
import { getMediaObject, getMediaUrl } from "@/lib/media"
import { stagger } from "@/lib/motion"
import { cn } from "@/lib/utils"
import type { Media } from "@/payload-types"
import { IconCheck, IconChevronRight, IconX } from "@tabler/icons-react"
import Image from "next/image"
import { Fragment } from "react"

interface CompareApplicationSectionProps {
    content?: CompareApplicationLayoutBlock | null
}

/*
 * Build-up timeline (seconds). Rows rise in one after another, each status mark pops in shortly after its row, and the
 * highlight of the featured column fades in last. Everything has finished within 1s, then the table is still.
 * The row step is 40ms, but shrinks for long tables so the last row still starts by LAST_ROW_START_MAX:
 * last row start + 0.6s highlight must end before 1s.
 */
const ROW_START = 0.1
const ROW_STEP = 0.04
const LAST_ROW_START_MAX = 0.35
const MARK_DELAY_AFTER_ROW = 0.15
const HIGHLIGHT_DURATION = 0.6

function getBuildUpTimeline(rowCount: number) {
    const step = rowCount > 1 ? Math.min(ROW_STEP, (LAST_ROW_START_MAX - ROW_START) / (rowCount - 1)) : ROW_STEP
    const rowDelay = (row: number) => stagger(row, ROW_START, step)
    return {
        row: (row: number) => ({ i: row, start: ROW_START, step }),
        markDelay: (row: number) => rowDelay(row) + MARK_DELAY_AFTER_ROW,
        // Starts as the last row comes in, so it settles together with the rows instead of trailing behind them.
        highlightDelay: rowDelay(rowCount - 1),
    }
}

const ROW_HOVER = "transition-colors duration-(--dur-fast) ease-out hover:bg-white/[0.03] motion-reduce:transition-none"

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

    return (
        <Section heading={content.sectionHeading} funnelType={content.sectionLayout ?? "center"} animation={{ preset: "none" }}>
            <PictorCard className="relative w-full overflow-hidden p-0!">
                <div className="overflow-x-auto rounded-[inherit]">
                    <div className="relative min-w-225">
                        {highlightedAppIndex >= 0 && (
                            <FadeInView
                                delay={timeline.highlightDelay}
                                duration={HIGHLIGHT_DURATION}
                                className="pointer-events-none absolute inset-y-0 z-0 bg-white/[0.06]"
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
                                    {apps.map((app) => {
                                        const logo = getMediaObject<Media>(app.logo)
                                        const logoUrl = getMediaUrl(logo?.url)
                                        const highlighted = Boolean(app.highlighted)
                                        return (
                                            <th key={app.id ?? app.name} scope="col" className="border-b border-white/10 px-4 py-6 text-center">
                                                <div className="mx-auto flex flex-col items-center gap-2">
                                                    <div
                                                        className={cn(
                                                            "relative flex size-10 items-center justify-center overflow-hidden rounded-xl",
                                                            highlighted ? "bg-white text-primary" : "bg-white/[0.05] text-secondary"
                                                        )}
                                                    >
                                                        {logoUrl ? (
                                                            <Image src={logoUrl} alt={logo?.alt || app.name} fill sizes="40px" className="object-contain p-2" />
                                                        ) : (
                                                            <span className="text-xs font-semibold">{app.logoFallback}</span>
                                                        )}
                                                    </div>
                                                    <span className="text-sm font-semibold text-white">{app.name}</span>
                                                </div>
                                            </th>
                                        )
                                    })}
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
                                                    blur={false}
                                                    {...rowMotion}
                                                    key={`${category.category}-${row.title}`}
                                                    className={cn(
                                                        ROW_HOVER,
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
                                            {index === 0 && button ? (
                                                <HapticButtonLink href={button.url} variant="white" className="whitespace-nowrap px-4! py-2!">
                                                    {button.label}
                                                </HapticButtonLink>
                                            ) : app.comparisonUrl && app.comparisonLinkLabel ? (
                                                <HapticButtonLink href={app.comparisonUrl} variant="brand" className="whitespace-nowrap text-sm!">
                                                    <span className="inline-flex items-center gap-1">
                                                        {app.comparisonLinkLabel.replace(/\s*\u203a$/u, "")}
                                                        <IconChevronRight size={14} aria-hidden="true" />
                                                    </span>
                                                </HapticButtonLink>
                                            ) : null}
                                        </td>
                                    ))}
                                </Reveal>
                            </tbody>
                        </table>
                        {content.footnote && <p className="relative z-10 px-4 py-3 text-xs text-tertiary">{content.footnote}</p>}
                    </div>
                </div>
            </PictorCard>
        </Section>
    )
}
