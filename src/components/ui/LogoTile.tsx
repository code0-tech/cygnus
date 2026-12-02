import { cn } from "@/lib/utils"
import Image from "next/image"

/** The Code0 logo on a dark tile, used as the visual anchor of call-to-action cards. */
export function LogoTile({ className }: { className?: string }) {
    return (
        <div className={cn("relative z-20 flex size-32 shrink-0 items-center justify-center rounded-2xl bg-light", className)}>
            <div className="relative isolate flex items-center justify-center rounded-2xl px-4 py-4 ring ring-white/5">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-2xl bg-linear-to-br from-primary via-primary to-slate-800" />
                <Image src="/code0_logo_white.png" width={120} height={120} alt="Code0 Logo" className="z-20" />
            </div>
        </div>
    )
}
