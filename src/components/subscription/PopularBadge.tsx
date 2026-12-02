import { StableBadge } from "@/components/ui/StableBadge"

/** Brand badge that marks the highlighted plan in pricing tables. */
export function PopularBadge({ label }: { label?: string | null }) {
    if (!label) return null

    return (
        <StableBadge border className="border! border-brand/20! bg-brand/5! px-2 py-0.5 text-xs text-brand!">
            {label}
        </StableBadge>
    )
}
