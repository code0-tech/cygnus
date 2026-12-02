import { glowColorsField } from "@/fields/glowColorsField"
import { linkField } from "@/fields/linkField"
import type { Block } from "payload"

export const BlogCtaBlock: Block = {
    slug: "blogCta",
    labels: {
        singular: "Blog CTA",
        plural: "Blog CTA Blocks",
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
            required: false,
            localized: true,
        },
        linkField({ name: "ctaLink", label: "CTA Link", required: true }),
        glowColorsField({ defaultColor: "magenta" }),
    ],
}
