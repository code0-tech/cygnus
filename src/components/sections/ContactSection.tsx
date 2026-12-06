"use client"

import { ContactForm } from "@/components/forms/ContactForm"
import { RevealHeadline } from "@/components/animations/RevealHeadline"
import { FormattedText, getHeadingColorClassName } from "@/components/ui/FormattedText"
import { useDesktopPinnedPosition } from "@/hooks/useDesktopPinnedPosition"
import type { ContactLayoutBlock } from "@/lib/cms"
import type { AppLocale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

interface ContactSectionProps {
    locale: AppLocale
    content?: ContactLayoutBlock | null
}

export function ContactSection({ locale, content }: ContactSectionProps) {
    const desktopTopOffset = 128
    const pageHeading = content?.heading ?? "Contact us"
    const pageDescription = content?.description ?? "Contact us if you want to know more about CodeZero."

    const { wrapperRef: desktopWrapperRef, containerRef: desktopContainerRef } = useDesktopPinnedPosition<HTMLElement, HTMLDivElement>(desktopTopOffset)

    return (
        <div className="mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-2">
            <section className="min-w-0">
                <RevealHeadline as="h1" text={pageHeading} delayStart={0.3} className={cn("typo-section-title", getHeadingColorClassName(pageHeading))} />
                <p className="typo-body mt-4 text-secondary">
                    <FormattedText text={pageDescription} />
                </p>
            </section>

            <section ref={desktopWrapperRef} className="relative min-w-0">
                <div ref={desktopContainerRef} className="relative z-10">
                    <ContactForm content={content} locale={locale} />
                </div>
            </section>
        </div>
    )
}
