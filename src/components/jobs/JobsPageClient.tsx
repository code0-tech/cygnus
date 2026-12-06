"use client"

import { Reveal } from "@/components/animations/Reveal"
import { RevealHeadline } from "@/components/animations/RevealHeadline"
import { CategoryNav } from "@/components/ui/CategoryNav"
import { getHeadingColorClassName } from "@/components/ui/FormattedText"
import { HERO_SEQUENCE } from "@/lib/motion"
import type { JobItem } from "@/lib/cms"
import { cn } from "@/lib/utils"
import { Button, Menu, MenuContent, MenuItem, MenuTrigger, TextInput } from "@code0-tech/pictor"
import { IconChevronDown, IconChevronRight, IconSearch } from "@tabler/icons-react"
import Link from "next/link"
import type { ChangeEvent } from "react"
import { useCategoryParam } from "@/hooks/useCategoryParam"
import { useMemo, useState } from "react"
import { useWebHaptics } from "web-haptics/react"

interface JobsPageContent {
    heading: string
    searchPlaceholder: string
    allLocationsLabel: string
    allJobTypesLabel: string
    allCategoriesLabel: string
    noJobsFoundLabel: string
}

interface JobsPageClientProps {
    jobs: JobItem[]
    locale: string
    content?: Partial<JobsPageContent> | null
}

const defaultContent: JobsPageContent = {
    heading: "Join Our Team",
    searchPlaceholder: "Search jobs",
    allLocationsLabel: "All locations",
    allJobTypesLabel: "All job types",
    allCategoriesLabel: "All categories",
    noJobsFoundLabel: "No jobs found for your filter.",
}

const ALL_CATEGORIES = "__all__"

const HOUSE_SURFACE = "bg-light shadow-[inset_0_1px_1px_#bfbfbf1a]"

// After the headline: category nav, filters and the list card one after another (stagger index 0-2 from CONTROLS_START),
// then the job rows inside the card (no blur, 40ms apart, like the tables) once the card is mostly in.
const CONTROLS_START = 0.3
const ROW_REVEAL = { start: 0.55, step: 0.04, blur: false } as const

export function JobsPageClient({ jobs, locale, content }: JobsPageClientProps) {
    const labels = { ...defaultContent, ...content }
    const [search, setSearch] = useState("")
    const [selectedLocation, setSelectedLocation] = useState(labels.allLocationsLabel)
    const [selectedType, setSelectedType] = useState(labels.allJobTypesLabel)

    const locations = useMemo(() => [labels.allLocationsLabel, ...Array.from(new Set(jobs.map((job) => job.location)))], [jobs, labels.allLocationsLabel])
    const jobTypes = useMemo(() => [labels.allJobTypesLabel, ...Array.from(new Set(jobs.map((job) => job.type)))], [jobs, labels.allJobTypesLabel])
    // Category values are the CMS select values (e.g. "engineering"), so they are stable across locales and fit in the URL.
    const categories = useMemo(() => Array.from(new Set(jobs.map((job) => job.category))), [jobs])
    const [selectedCategory, setSelectedCategory] = useCategoryParam(categories)

    const filteredJobs = useMemo(() => {
        const searchTerm = search.trim().toLowerCase()

        return jobs.filter((job) => {
            const matchesSearch = searchTerm.length === 0 || `${job.title} ${job.location} ${job.description}`.toLowerCase().includes(searchTerm)

            const matchesLocation = selectedLocation === labels.allLocationsLabel || job.location === selectedLocation
            const matchesType = selectedType === labels.allJobTypesLabel || job.type === selectedType
            const matchesCategory = selectedCategory === null || job.category === selectedCategory

            return matchesSearch && matchesLocation && matchesType && matchesCategory
        })
    }, [jobs, labels.allJobTypesLabel, labels.allLocationsLabel, search, selectedCategory, selectedLocation, selectedType])

    return (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
            <RevealHeadline as="h1" text={labels.heading} delayStart={HERO_SEQUENCE.headline} className={cn("typo-section-title", getHeadingColorClassName(labels.heading))} />

            <Reveal i={0} start={CONTROLS_START}>
                <CategoryNav
                    label={labels.allCategoriesLabel}
                    options={[{ value: ALL_CATEGORIES, label: labels.allCategoriesLabel }, ...categories.map((category) => ({ value: category, label: category }))]}
                    selected={selectedCategory ?? ALL_CATEGORIES}
                    onSelect={(value) => setSelectedCategory(value === ALL_CATEGORIES ? null : (value as JobItem["category"]))}
                />
            </Reveal>

            {/* Layout lives on our own wrappers: pictor's className lands on inner elements, not the outer box. */}
            <Reveal i={1} start={CONTROLS_START} className="flex flex-col gap-2 sm:flex-row">
                <div className="min-w-0 flex-1">
                    <TextInput
                        value={search}
                        onChange={(event: ChangeEvent<HTMLInputElement>) => setSearch(event.currentTarget.value)}
                        placeholder={labels.searchPlaceholder}
                        left={<IconSearch size={13} />}
                        clearable
                        className="w-full! text-white!"
                    />
                </div>
                <div className="w-full shrink-0 sm:w-44">
                    <FilterMenu options={locations} selected={selectedLocation} onSelect={setSelectedLocation} />
                </div>
                <div className="w-full shrink-0 sm:w-44">
                    <FilterMenu options={jobTypes} selected={selectedType} onSelect={setSelectedType} />
                </div>
            </Reveal>

            {filteredJobs.length > 0 ? (
                <Reveal i={2} start={CONTROLS_START} className={cn("divide-y divide-white/5 overflow-hidden rounded-3xl", HOUSE_SURFACE)}>
                    {filteredJobs.map((job, index) => (
                        <Reveal key={job.id} i={index} {...ROW_REVEAL}>
                            <JobRow job={job} locale={locale} />
                        </Reveal>
                    ))}
                </Reveal>
            ) : (
                <Reveal className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-white/10 py-16 text-center">
                    <IconSearch size={20} className="text-tertiary" />
                    <p className="text-sm text-tertiary">{labels.noJobsFoundLabel}</p>
                </Reveal>
            )}
        </div>
    )
}

function FilterMenu({ options, selected, onSelect }: { options: string[]; selected: string; onSelect: (value: string) => void }) {
    return (
        <Menu modal={false}>
            <MenuTrigger asChild>
                <Button className="w-full! justify-between gap-2! capitalize">
                    {selected}
                    <IconChevronDown size={16} />
                </Button>
            </MenuTrigger>
            <MenuContent className="w-(--radix-dropdown-menu-trigger-width)">
                {options.map((option) => (
                    <MenuItem key={option} onClick={() => onSelect(option)} className="capitalize">
                        {option}
                    </MenuItem>
                ))}
            </MenuContent>
        </Menu>
    )
}

function JobRow({ job, locale }: { job: JobItem; locale: string }) {
    const { trigger } = useWebHaptics()

    return (
        <Link
            href={`/${locale}/jobs/${job.slug}`}
            onClick={() => trigger("medium")}
            className="group grid grid-cols-[minmax(0,1fr)_1.5rem] items-center gap-4 px-5 py-4 transition-colors hover:bg-white/2 md:grid-cols-[minmax(0,1fr)_9rem_9rem_1.5rem]"
        >
            <div className="flex min-w-0 flex-col">
                <span className="truncate font-semibold text-white">{job.title}</span>
                <span className="truncate text-xs text-tertiary capitalize md:hidden">
                    {job.location} · {job.type}
                </span>
                <span className="hidden truncate text-xs text-tertiary capitalize md:block">{job.category}</span>
            </div>
            <span className="hidden text-sm text-secondary capitalize md:block">{job.location}</span>
            <span className="hidden text-sm text-secondary capitalize md:block">{job.type}</span>
            <IconChevronRight size={18} className="text-tertiary transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
        </Link>
    )
}
