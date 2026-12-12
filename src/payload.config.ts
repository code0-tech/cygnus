import { postgresAdapter } from "@payloadcms/db-postgres"
import { nodemailerAdapter } from "@payloadcms/email-nodemailer"
import { seoPlugin } from "@payloadcms/plugin-seo"
import { BlocksFeature, CodeBlock, FixedToolbarFeature, lexicalEditor } from "@payloadcms/richtext-lexical"
import path from "path"
import { buildConfig } from "payload"
import sharp from "sharp"
import { fileURLToPath } from "url"
import nodemailer from "nodemailer"
import { Actions } from "./collections/actions"
import { Blog } from "./collections/blog"
import { BlogCategories } from "./collections/blogCategories"
import { Checkout } from "./globals/checkout"
import { CookieBanner } from "./globals/cookieBanner"
import { Errors } from "./globals/errors"
import { Footer } from "./globals/footer"
import { Jobs } from "./collections/jobs"
import { LicenseDialogs } from "./globals/licenseDialogs"
import { LicenseToasts } from "./globals/licenseToasts"
import { Licenses } from "./globals/licenses"
import { Media } from "./collections/media"
import { Navigation } from "./globals/navigation"
import { Pages } from "./collections/pages"
import { SubscriptionCollection } from "./globals/subscriptionConfig"
import { TeamMembers } from "./collections/teamMembers"
import { Users } from "./collections/users"
import { GraphLexicalBlock, PlaygroundLexicalBlock, TriggerLexicalBlock } from "./lib/richText/customLexicalBlocks"
import { DEFAULT_SITE_URL, resolveSiteUrl } from "./lib/siteConfig"
import { withCmsRevalidation, withGlobalCmsRevalidation } from "./lib/cmsCache"
import { backfillBlogReadingTimes } from "./lib/blogReadingTimeBackfill"
import { payloadAiPlugin } from "@mvriu5/payload-ai"
import { payloadColorPlugin } from "@mvriu5/payload-color-picker"
import { payloadIconPlugin } from "@mvriu5/payload-icon-picker"
import * as SimpleIcons from "@icons-pack/react-simple-icons"
import * as TablerIcons from "@tabler/icons-react"
import { simpleIconsAdapter } from "@mvriu5/payload-icon-picker/adapters/simple-icons"
import { tablerIconAdapter } from "@mvriu5/payload-icon-picker/adapters/tabler"
import { payloadPortablePlugin } from "@mvriu5/payload-portable-plugin"

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const smtpHost = process.env.SMTP_HOST
const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build" || process.env.npm_lifecycle_event === "build"
const isDevelopment = process.env.NODE_ENV === "development"
const payloadServerURL = resolveSiteUrl().origin
const allowedOrigins = Array.from(new Set([payloadServerURL, "http://localhost:3000", "https://localhost:3000", DEFAULT_SITE_URL]))
const shouldSkipEmailVerify = isDevelopment || isBuildPhase || process.env.PAYLOAD_SKIP_EMAIL_VERIFY === "true" || !smtpHost
const smtpTransport = nodemailer.createTransport({
    host: smtpHost,
    port: Number(process.env.SMTP_PORT),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
})

export default buildConfig({
    serverURL: payloadServerURL,
    cors: allowedOrigins,
    csrf: allowedOrigins,
    admin: {
        user: Users.slug,
        importMap: {
            baseDir: path.resolve(dirname),
        },
        components: {
            graphics: {
                Icon: "/graphics/Icon.tsx#Icon",
                Logo: "/graphics/Logo.tsx#Logo",
            },
        },
        livePreview: {
            url: "http://localhost:3000",
            collections: ["pages", "jobs", "actions", "team-members", "blog"],
        },
        meta: {
            titleSuffix: "- CodeZero",
            icons: [
                {
                    type: "image/ico",
                    rel: "icon",
                    url: "/favicon.ico",
                },
            ],
        },
    },
    localization: {
        locales: ["en", "de"],
        defaultLocale: "en",
    },
    // Content changes invalidate the cross-request CMS cache (src/lib/cmsCache.ts). Users are not site content.
    collections: [Users, ...[Media, Pages, Actions, Jobs, Blog, BlogCategories, TeamMembers].map(withCmsRevalidation)],
    globals: [Navigation, Footer, CookieBanner, SubscriptionCollection, Checkout, Licenses, LicenseDialogs, LicenseToasts, Errors].map(withGlobalCmsRevalidation),
    jobs: {
        autoRun: [
            {
                cron: "*/5 * * * *", // Check every 5 minutes
                queue: "default",
            },
        ],
    },
    editor: lexicalEditor({
        features: ({ defaultFeatures }) => [
            ...defaultFeatures,
            FixedToolbarFeature(),
            BlocksFeature({
                blocks: [CodeBlock(), TriggerLexicalBlock, GraphLexicalBlock, PlaygroundLexicalBlock],
            }),
        ],
    }),
    email: nodemailerAdapter({
        defaultFromAddress: process.env.CONTACT_FROM_EMAIL!,
        defaultFromName: "Payload Mail",
        skipVerify: shouldSkipEmailVerify,
        transport: smtpTransport,
    }),
    secret: process.env.PAYLOAD_SECRET || "",
    typescript: {
        outputFile: path.resolve(dirname, "payload-types.ts"),
    },
    db: postgresAdapter({
        allowIDOnCreate: true,
        generateSchemaOutputFile: process.env.PAYLOAD_SCHEMA_OUTPUT_FILE?.trim() || path.resolve(dirname, "payload-schema.snapshot"),
        pool: {
            connectionString: process.env.DATABASE_URL,
        },
    }),
    sharp,
    onInit: async (payload) => {
        // Fills reading times the migration could not, e.g. when the development schema was pushed instead of migrated.
        try {
            const filled = await backfillBlogReadingTimes(payload.db.drizzle)
            if (filled > 0) payload.logger.info(`Stored the reading time of ${filled} blog post locale(s).`)
        } catch (error) {
            // The column is missing until the migration ran (e.g. while `payload migrate` itself starts up).
            payload.logger.warn({ err: error }, "Blog reading time backfill skipped.")
        }
    },
    plugins: [
        payloadColorPlugin({
            suggestedColors: ["#030014", "#0f0c1f", "#b8b5ca", "#9695a0", "#7af69a", "#5e9a00", "#f2a700", "#d30046", "#72f896", "#f8f172", "#72c9f8", "#7472f8", "#f872e2"],
        }),
        payloadPortablePlugin({
            importMode: "merge",
        }),
        seoPlugin({
            collections: ["pages", "blog"],
            uploadsCollection: "media",
            generateTitle: ({ doc }) => doc?.title,
            generateDescription: ({ doc }) => doc?.shortDescription,
            generateImage: ({ doc }) => doc?.heroImage,
            generateURL: ({ collectionConfig, doc, locale }) => {
                if (!doc?.slug || !locale) return ""

                if (collectionConfig?.slug === "blog") {
                    return `${payloadServerURL}/${locale}/blog/${doc.slug}`
                }

                if (collectionConfig?.slug === "pages") {
                    const pagePath = doc.slug === "main" ? `/${locale}` : `/${locale}/${doc.slug}`
                    return `${payloadServerURL}${pagePath}`
                }

                return ""
            },
        }),
        payloadIconPlugin({
            icons: [
                ...tablerIconAdapter(TablerIcons, {
                    label: ({ defaultLabel, prefix }) => `${prefix}:${defaultLabel.replace(/^Icon/, "")}`,
                    prefix: "tabler",
                }),
                ...simpleIconsAdapter(SimpleIcons, {
                    prefix: "si",
                }),
            ],
        }),
        payloadAiPlugin({
            media: {
                acceptedMimeTypes: ["image/*"],
                collectionSlug: "media",
                enabled: true,
                maxFileSize: 10 * 1024 * 1024,
            },
            collections: {
                media: {
                    read: true,
                    create: true,
                    update: true,
                    delete: false,
                },
                users: {
                    read: true,
                    create: false,
                    update: false,
                    delete: false,
                },
                pages: {
                    read: true,
                    create: true,
                    update: true,
                    delete: false,
                },
                actions: true,
                jobs: true,
                blog: {
                    read: true,
                    create: true,
                    update: true,
                    delete: false,
                },
                "blog-categories": {
                    read: true,
                    create: true,
                    update: true,
                    delete: false,
                },
                "team-members": {
                    read: true,
                    create: true,
                    update: true,
                    delete: false,
                },
            },
        }),
    ],
})
