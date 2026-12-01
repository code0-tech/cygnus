import { Card } from "@/components/ui/Card"
import { HapticButtonLink } from "@/components/ui/HapticButtonLink"
import { InteractiveGridPattern } from "@/components/ui/InteractiveGridPattern"
import type { BlogCtaLayoutBlock } from "@/lib/cms"
import { localizeHref, type AppLocale } from "@/lib/i18n"
import Image from "next/image"

interface BlogCtaSectionProps {
    content: BlogCtaLayoutBlock
    locale: AppLocale
}

export function BlogCtaSection({ content, locale }: BlogCtaSectionProps) {
    return (
        <Card size="lg" className={"w-full p-0 overflow-hidden bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]"}>
            <div className={"relative flex w-full flex-col items-center justify-center overflow-hidden rounded-3xl px-6 py-10 sm:px-10 sm:py-12"}>
                <InteractiveGridPattern className="opacity-60 mask-[radial-gradient(600px_circle_at_center,white,transparent)] rounded-3xl" width={40} height={40} squares={[35, 15]} />
                <div
                    className={
                        "pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(255,255,255,0.14),transparent_24%),radial-gradient(circle_at_50%_22%,rgba(191,90,242,0.18),transparent_34%),radial-gradient(circle_at_50%_18%,rgba(255,255,255,0.08),transparent_20%)] md:bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.14),transparent_32%),radial-gradient(circle_at_20%_50%,rgba(191,90,242,0.14),transparent_38%),radial-gradient(circle_at_78%_48%,rgba(255,255,255,0.08),transparent_28%)]"
                    }
                />

                <div className={"relative z-20 flex w-full max-w-4xl flex-col items-center gap-8 text-center md:flex-row md:items-center md:text-left"}>
                    <div className={"relative flex size-32 shrink-0 items-center justify-center rounded-3xl border border-white/10 bg-light md:size-40"}>
                        <div className={"relative isolate flex items-center justify-center rounded-3xl ring ring-white/10 px-4 py-4"}>
                            <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[1.25rem] bg-linear-to-br from-primary via-primary to-slate-900" />
                            <Image src={"/code0_logo_white.png"} width={"120"} height={"120"} alt={"Code0 Logo"} className={"z-20"} />
                        </div>
                    </div>

                    <div className={"z-20 flex max-w-2xl flex-col items-center text-center md:items-start md:text-left"}>
                        <p className={"max-w-xl text-3xl font-extrabold leading-tight text-white"}>{content.heading}</p>
                        {content.subheading && <p className={"mb-4 max-w-xl text-base leading-7 text-secondary"}>{content.subheading}</p>}
                        <HapticButtonLink href={localizeHref(content.ctaLink.url, locale)} variant="normal" className={"h-11 rounded-xl px-8! bg-white/90! text-primary! hover:bg-white!"}>
                            {content.ctaLink.label}
                        </HapticButtonLink>
                    </div>
                </div>
            </div>
        </Card>
    )
}
