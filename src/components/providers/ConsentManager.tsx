import { previewing } from "@/lib/cms.config"
import { getCookieBanner } from "@/lib/cms"
import { getClientConfig } from "@/lib/clientConfig.server"
import type { AppLocale } from "@/lib/i18n"
import type { CookieBanner as CookieBannerContent } from "@code0-tech/cygnus-cms/types"
import type { ReactNode } from "react"
import { ConsentManagerClient } from "./ConsentManagerClient"

interface ConsentManagerProps {
    children: ReactNode
    locale: AppLocale
}

function getOptionalValue(value?: string | null) {
    const trimmedValue = value?.trim()
    return trimmedValue ? trimmedValue : undefined
}

function mapCookieBannerTranslations(content: CookieBannerContent | null) {
    return {
        common: {
            acceptAll: getOptionalValue(content?.common?.acceptAll),
            rejectAll: getOptionalValue(content?.common?.rejectAll),
            customize: getOptionalValue(content?.common?.customize),
            save: getOptionalValue(content?.common?.save),
        },
        cookieBanner: {
            title: getOptionalValue(content?.cookieBanner?.title),
            description: getOptionalValue(content?.cookieBanner?.description),
        },
        consentManagerDialog: {
            title: getOptionalValue(content?.consentManagerDialog?.title),
            description: getOptionalValue(content?.consentManagerDialog?.description),
        },
        consentTypes: {
            necessary: {
                title: getOptionalValue(content?.consentTypes?.necessary?.title),
                description: getOptionalValue(content?.consentTypes?.necessary?.description),
            },
            measurement: {
                title: getOptionalValue(content?.consentTypes?.measurement?.title),
                description: getOptionalValue(content?.consentTypes?.measurement?.description),
            },
            marketing: {
                title: getOptionalValue(content?.consentTypes?.marketing?.title),
                description: getOptionalValue(content?.consentTypes?.marketing?.description),
            },
        },
    }
}

export default async function ConsentManager({ children, locale }: ConsentManagerProps) {
    const [englishContent, germanContent, activeContent] = await Promise.all([getCookieBanner("en"), getCookieBanner("de"), getCookieBanner(locale)])
    const { gaMeasurementId } = getClientConfig()
    const legalLinks = {
        privacyPolicy: {
            href: activeContent?.legalLinks?.privacyPolicy?.href ?? "",
            label: getOptionalValue(activeContent?.legalLinks?.privacyPolicy?.label),
        },
        termsOfService: {
            href: activeContent?.legalLinks?.termsOfService?.href ?? "",
            label: getOptionalValue(activeContent?.legalLinks?.termsOfService?.label),
        },
    }
    const i18n = {
        locale,
        messages: {
            en: mapCookieBannerTranslations(englishContent),
            de: mapCookieBannerTranslations(germanContent),
        },
    }

    return (
        <ConsentManagerClient preview={await previewing()} gaMeasurementId={gaMeasurementId} legalLinks={legalLinks} i18n={i18n}>
            {children}
        </ConsentManagerClient>
    )
}
