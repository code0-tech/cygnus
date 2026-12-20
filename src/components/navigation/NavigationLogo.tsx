import type { NavigationLogoData } from "@/lib/navigation"
import { getMediaUrl } from "@/lib/media"
import Image from "next/image"

/**
 * Logo from the navigation global, or the bundled Code0 logo when none is set.
 *
 * The CMS URL goes through getMediaUrl like every other media file (older exports may store absolute URLs, which next/image
 * would reject for unconfigured hosts). `unoptimized`: logos are usually SVGs, which the image optimizer refuses to
 * serve, and at 32px there is nothing to gain from resizing.
 */
const LOGO_MAX_HEIGHT = 32

export function NavigationLogo({ logo }: { logo?: NavigationLogoData }) {
    const src = logo && typeof logo !== "number" ? getMediaUrl(logo.url) : ""
    if (src && logo && typeof logo !== "number") {
        // At most 32px high and 144px wide: square marks render at 32×32, wide wordmarks keep their aspect ratio.
        const width = logo.width && logo.height ? Math.round((LOGO_MAX_HEIGHT * logo.width) / logo.height) : LOGO_MAX_HEIGHT
        return (
            <Image
                src={src}
                width={width}
                height={LOGO_MAX_HEIGHT}
                alt={logo.alt ?? "Code0 Logo"}
                loading="eager"
                unoptimized
                className="h-auto max-h-8 w-auto max-w-36 object-contain object-left"
            />
        )
    }

    return <Image src="/code0_logo_white.svg" width={32} height={32} alt="Code0 Logo" loading="eager" />
}
