"use client"

import { getMediaUrl } from "@/lib/media"
import { cn } from "@/lib/utils"
import type { Media } from "@code0-tech/cygnus-cms/types"
import { Avatar } from "@code0-tech/pictor"
import Image from "next/image"

function getInitials(name: string) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("")
}

interface PersonAvatarProps {
    name: string
    image?: Media | null
    size: number
    className?: string
}

/**
 * Round avatar of a person: their photo when available, otherwise Pictor's character avatar with their initials.
 * Photos stay on next/image for optimization and a meaningful alt text, which Pictor's image avatar does not offer.
 */
export function PersonAvatar({ name, image, size, className }: PersonAvatarProps) {
    const imageUrl = getMediaUrl(image?.url)

    if (imageUrl) {
        return <Image src={imageUrl} alt={image?.alt || name} width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />
    }

    // The character avatar shows the first two characters of its identifier, so the initials are passed as identifier.
    // Pictor sizes the text at 75% of the avatar, meant for one character on a square tile; two initials in a circle
    // need a smaller font so they are not cut off by the rounding. --size is set by Pictor on the avatar content.
    return (
        <Avatar
            identifier={getInitials(name)}
            type="character"
            size={size}
            aria-label={name}
            className={cn("shrink-0 rounded-full [&_p]:font-semibold! [&_p]:[font-size:calc(var(--size)*0.5px)]!", className)}
        />
    )
}
