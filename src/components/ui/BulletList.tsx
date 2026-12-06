import { Reveal } from "@/components/animations/Reveal"
import { StaggerItem } from "@/components/animations/Stagger"
import { cn } from "@/lib/utils"

interface BulletListProps {
    points?: (string | null | undefined)[] | null
    className?: string
    /** Animate as a standalone <Reveal> item instead of a StaggerItem inside a StaggerContainer. */
    reveal?: { i: number; start: number }
}

/** Whether BulletList renders anything for these points. */
export function hasBulletPoints(points?: (string | null | undefined)[] | null) {
    return Boolean(points?.some(Boolean))
}

/** Bullet points with brand dots, animated as one item. Renders nothing without points. */
export function BulletList({ points, className, reveal }: BulletListProps) {
    const visiblePoints = points?.filter((point): point is string => Boolean(point)) ?? []
    if (visiblePoints.length === 0) return null

    const listClassName = cn("grid gap-2 text-sm text-secondary md:text-base", className)
    const items = visiblePoints.map((point, index) => (
        <li key={`${point}-${index}`} className="flex items-start gap-3">
            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
            <span>{point}</span>
        </li>
    ))

    if (reveal) {
        return (
            <Reveal as="ul" i={reveal.i} start={reveal.start} className={listClassName}>
                {items}
            </Reveal>
        )
    }

    return (
        <StaggerItem as="ul" className={listClassName}>
            {items}
        </StaggerItem>
    )
}
