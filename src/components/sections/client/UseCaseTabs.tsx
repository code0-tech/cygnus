"use client"

import { Reveal } from "@/components/animations/Reveal"
import { INSTANT_TRANSITION, usePrefersReducedMotion } from "@/components/animations/reducedMotion"
import { dur, ease } from "@/lib/motion"
import { LinkButton } from "@/components/ui/LinkButton"
import { PlaygroundFrame } from "@/components/ui/PlaygroundFrame"
import { cn } from "@/lib/utils"
import { Card } from "@code0-tech/pictor"
import { m as motion } from "motion/react"
import Image from "next/image"
import { useId, useRef, useState, type KeyboardEvent } from "react"

export interface UseCaseTabItem {
    id: string
    title: string
    description: string | null
    mediaType: "image" | "playground"
    playgroundUrl: string | null
    imageUrl: string | null
    imageAlt: string
    link: { label: string; url: string } | null
}

interface UseCaseTabsProps {
    items: UseCaseTabItem[]
}

export function UseCaseTabs({ items }: UseCaseTabsProps) {
    const [activeIndex, setActiveIndex] = useState(0)
    const reduced = usePrefersReducedMotion()
    const [visited, setVisited] = useState<ReadonlySet<number>>(() => new Set([0]))
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
    const baseId = useId()
    const tabId = (index: number) => `${baseId}-tab-${index}`
    const panelId = (index: number) => `${baseId}-panel-${index}`

    const selectTab = (index: number, focus = false) => {
        const nextIndex = (index + items.length) % items.length
        setActiveIndex(nextIndex)
        setVisited((current) => (current.has(nextIndex) ? current : new Set(current).add(nextIndex)))
        if (focus) tabRefs.current[nextIndex]?.focus()
    }

    // Roving focus as in the WAI-ARIA tabs pattern: arrows move between use cases, Home/End jump to the ends.
    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        const keyActions: Record<string, () => void> = {
            ArrowDown: () => selectTab(index + 1, true),
            ArrowRight: () => selectTab(index + 1, true),
            ArrowUp: () => selectTab(index - 1, true),
            ArrowLeft: () => selectTab(index - 1, true),
            Home: () => selectTab(0, true),
            End: () => selectTab(items.length - 1, true),
        }
        const action = keyActions[event.key]
        if (!action) return

        event.preventDefault()
        action()
    }

    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            {/* On large screens the media card alone sets the row height and the tab list is taken out of the flow. All three
                tabs fit beside it without scrolling: titles are clamped to 2 lines (compact card title size), and only the
                selected tab shows its description (max 3 lines) and link. The overflow-y-auto is a fallback only. */}
            <div className="relative min-h-0">
                <div role="tablist" aria-orientation="vertical" className="flex flex-col gap-2 lg:absolute lg:inset-0 lg:overflow-y-auto lg:[scrollbar-width:thin]">
                    {items.map((item, index) => {
                        const active = index === activeIndex
                        const link = item.link

                        return (
                            // Every card keeps Pictor's normal variant so the background can fade instead of switching classes.
                            // Pictor's .card sets display: block, so the flex layout needs !important to apply.
                            // Tabs rise in one after another; the media card joins with the second one.
                            <Reveal key={item.id} i={index}>
                                <Card
                                    color="secondary"
                                    paddingSize="lg"
                                    className={cn(
                                        "flex! shrink-0 flex-col transition-[background-color,box-shadow] duration-(--dur-fast) ease-out-expo",
                                        !active && "bg-transparent! shadow-none! hover:bg-white/3!"
                                    )}
                                >
                                    <button
                                        ref={(element) => {
                                            tabRefs.current[index] = element
                                        }}
                                        id={tabId(index)}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        aria-controls={panelId(index)}
                                        tabIndex={active ? 0 : -1}
                                        onClick={() => selectTab(index)}
                                        onKeyDown={(event) => handleKeyDown(event, index)}
                                        className="flex cursor-pointer flex-col rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
                                    >
                                        <span className={cn("typo-small-card-title line-clamp-2 transition-colors duration-(--dur-fast)", active ? "text-white" : "text-white/70")}>{item.title}</span>
                                    </button>

                                    {/* Description and link stay rendered and open by animating their grid row from 0fr to 1fr, so the
                                    selected card grows smoothly and the others stay compact. */}
                                    {(item.description || link) && (
                                        <div
                                            inert={!active}
                                            aria-hidden={!active}
                                            className={cn(
                                                "grid transition-[grid-template-rows,opacity] duration-(--dur-base) ease-out-expo",
                                                active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                                            )}
                                        >
                                            <div className="min-h-0 overflow-hidden">
                                                {item.description && <p className="typo-body line-clamp-3 pt-2 text-secondary">{item.description}</p>}
                                                {link && (
                                                    <div className="pt-4">
                                                        <LinkButton href={link.url}>{link.label}</LinkButton>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </Card>
                            </Reveal>
                        )
                    })}
                </div>
            </div>

            {/* Pictor's .card--secondary sets border: none outside Tailwind's layers, so the border needs !important to apply. */}
            <Reveal i={1}>
                <Card color="secondary" className="relative h-80 overflow-hidden border! border-white/5! p-0! md:h-112">
                    {items.map((item, index) => {
                        const active = index === activeIndex
                        // A panel mounts the first time it is opened and then stays, so a playground keeps its state when switching back.
                        if (!active && !visited.has(index)) return null

                        return (
                            <motion.div
                                key={item.id}
                                id={panelId(index)}
                                role="tabpanel"
                                aria-labelledby={tabId(index)}
                                aria-hidden={!active}
                                inert={!active}
                                initial={{ opacity: 0 }}
                                animate={active ? { opacity: 1, visibility: "visible" } : { opacity: 0, transitionEnd: { visibility: "hidden" } }}
                                transition={reduced ? INSTANT_TRANSITION : { duration: dur.base, ease }}
                                className="absolute inset-0 bg-primary"
                                style={{ zIndex: active ? 1 : 0 }}
                            >
                                {item.mediaType === "playground" ? (
                                    <PlaygroundFrame url={item.playgroundUrl} title={`${item.title} playground`} />
                                ) : (
                                    item.imageUrl && <Image src={item.imageUrl} alt={item.imageAlt} fill sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover object-center" />
                                )}
                            </motion.div>
                        )
                    })}
                </Card>
            </Reveal>
        </div>
    )
}
