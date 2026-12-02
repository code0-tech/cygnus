import { cn } from "@/lib/utils"
import Image from "next/image"

/**
 * The Code0 logo on a dark tile, used as the visual anchor of call-to-action cards.
 * The inner tile and the logo scale with the outer size, so the tile can be resized through className.
 */
export function LogoTile({ className }: { className?: string }) {
    return (
        <div className={cn("relative z-20 flex size-38 shrink-0 items-center justify-center rounded-2xl bg-light", className)}>
            <div className="relative isolate flex size-full items-center justify-center rounded-2xl p-4 ring ring-white/5">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-2xl bg-linear-to-br from-primary via-primary to-slate-800" />
                <Image src="/code0_logo_white.png" width={120} height={120} alt="Code0 Logo" className="z-20 size-full object-contain" />
            </div>
        </div>
    )
}
