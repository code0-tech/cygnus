import { linkField } from "@/fields/linkField"
import type { Block } from "payload"

export const CtaBlock: Block = {
    slug: "cta",
    labels: {
        singular: "CTA",
        plural: "CTA Blocks",
    },
    fields: [
        {
            name: "heading",
            type: "text",
            required: true,
            localized: true,
        },
        {
            name: "subheading",
            type: "text",
            required: true,
            localized: true,
        },
        linkField({ name: "ctaLink", label: "CTA Link", required: true }),
        {
            name: "glowColors",
            label: "Glow Colors",
            type: "select",
            hasMany: true,
            required: false,
            defaultValue: ["pink"],
            options: [
                { label: "Pink", value: "pink" },
                { label: "Brand", value: "brand" },
                { label: "Aqua", value: "aqua" },
                { label: "Blue", value: "blue" },
                { label: "Magenta", value: "magenta" },
                { label: "Lime", value: "lime" },
                { label: "Yellow", value: "yellow" },
                { label: "Neutral", value: "neutral" },
            ],
            admin: {
                description: "Colors of the soft glow behind the CTA content. Several colors blend into a gradient from left to right.",
            },
        },
    ],
}
