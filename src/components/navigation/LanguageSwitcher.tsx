"use client"

import { LOCALE_COOKIE_MAX_AGE_SECONDS, LOCALE_COOKIE_NAME, SUPPORTED_LOCALES, switchLocalePath, type AppLocale } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { IconWorld } from "@tabler/icons-react"
import { usePathname } from "next/navigation"
import React from "react"

const LOCALE_LABELS: Record<AppLocale, { short: string; name: string }> = {
    en: { short: "EN", name: "English" },
    de: { short: "DE", name: "Deutsch" },
}

const SWITCHER_LABELS: Record<AppLocale, string> = {
    en: "Language",
    de: "Sprache",
}

function persistLocale(locale: AppLocale) {
    const secure = window.location.protocol === "https:" ? "; secure" : ""
    document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE_SECONDS}; samesite=lax${secure}`
}

interface LanguageSwitcherProps {
    locale: AppLocale
    className?: string
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ locale, className }) => {
    const pathname = usePathname() ?? `/${locale}`

    return (
        <nav aria-label={SWITCHER_LABELS[locale]} className={cn("flex items-center gap-2 text-xs", className)}>
            <IconWorld size={14} aria-hidden="true" className="text-tertiary" />
            {SUPPORTED_LOCALES.map((targetLocale, index) => {
                const isActive = targetLocale === locale
                const { short, name } = LOCALE_LABELS[targetLocale]

                return (
                    <React.Fragment key={targetLocale}>
                        {index > 0 && <span className="h-3 w-px bg-white/10" aria-hidden="true" />}
                        {/* A full navigation is intentional: the root layout (`<html lang>`) only re-renders on a document request. */}
                        <a
                            href={switchLocalePath(pathname, targetLocale)}
                            hrefLang={targetLocale}
                            lang={targetLocale}
                            aria-label={name}
                            aria-current={isActive ? "true" : undefined}
                            onClick={(event) => {
                                event.preventDefault()
                                persistLocale(targetLocale)
                                if (isActive) return
                                // Keep query string and hash so the visitor stays where they were.
                                const { search, hash } = window.location
                                window.location.assign(`${switchLocalePath(pathname, targetLocale)}${search}${hash}`)
                            }}
                            className={cn("transition-colors hover:text-white", isActive ? "text-white" : "text-tertiary")}
                        >
                            {short}
                        </a>
                    </React.Fragment>
                )
            })}
        </nav>
    )
}
