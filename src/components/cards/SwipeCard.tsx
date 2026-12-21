"use client"

import { cn } from "@/lib/utils"
import { getMediaUrl } from "@/lib/media"
import type { Media } from "@code0-tech/cygnus-cms/types"
import Image from "next/image"
import { LinkButton } from "../ui/LinkButton"
import { PlaygroundFrame } from "../ui/PlaygroundFrame"

interface SwipeCardProps {
    title: string
    description: string
    image?: Media | number | null
    mediaType?: "image" | "playground" | null
    playgroundUrl?: string | null
    link?: {
        label?: string | null
        url?: string | null
    } | null
    isFocused?: boolean
    className?: string
}

export function SwipeCard({ title, description, image, mediaType, playgroundUrl, link, className }: SwipeCardProps) {
    const imageUrl = typeof image === "object" ? getMediaUrl(image?.url) : ""
    const isPlayground = mediaType === "playground"

    return (
        <div className={cn("group relative flex flex-col overflow-hidden rounded-3xl bg-light shadow-[inset_0_1px_1px_#bfbfbf1a] transition-all duration-(--dur-base) ease-out-expo", className)}>
            <div className="relative flex flex-col items-stretch justify-start rounded-2xl">
                <div className={"p-2"}>
                    {isPlayground ? (
                        <div className="relative aspect-video w-full overflow-hidden rounded-2xl">
                            <PlaygroundFrame url={playgroundUrl} title={`${title} playground`} />
                        </div>
                    ) : imageUrl ? (
                        <div className="relative overflow-hidden aspect-video w-full rounded-2xl">
                            <Image src={imageUrl} alt={title} fill sizes="(min-width: 768px) 66vw, 100vw" className="object-fill" />
                        </div>
                    ) : (
                        <div className="relative w-full aspect-video bg-primary/40 rounded-2xl" />
                    )}
                </div>

                <div className="flex flex-col gap-2 p-3 sm:p-4">
                    <h3 className="typo-card-title line-clamp-2 flex-none text-white">{title}</h3>
                    <p className="typo-body text-secondary">{description}</p>

                    {link?.url && link?.label && (
                        <div className="min-w-0 flex-none pt-1">
                            <LinkButton href={link.url} className="max-w-full min-w-0">
                                <span className="min-w-0 truncate">{link.label}</span>
                            </LinkButton>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
