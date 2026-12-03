import { StaggerItem } from "@/components/animations/Stagger"
import { cn } from "@/lib/utils"

/** Bullet points with brand dots, animated as one stagger item. Renders nothing without points. */
export function BulletList({ points, className }: { points?: (string | null | undefined)[] | null; className?: string }) {
    const visiblePoints = points?.filter((point): point is string => Boolean(point)) ?? []
    if (visiblePoints.length === 0) return null

    return (
        <StaggerItem as="ul" className={cn("grid gap-2 text-sm text-secondary md:text-base", className)}>
            {visiblePoints.map((point, index) => (
                <li key={`${point}-${index}`} className="flex items-start gap-3">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                    <span>{point}</span>
                </li>
            ))}
        </StaggerItem>
    )
}
