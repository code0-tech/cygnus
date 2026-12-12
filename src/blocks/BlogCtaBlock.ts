import { glowColorsField } from "@/fields/glowColorsField"
import { linkField } from "@/fields/linkField"
import { headingField, subheadingField } from "@/fields/textFields"
import type { Block } from "payload"

export const BlogCtaBlock: Block = {
    slug: "blogCta",
    labels: {
        singular: "Blog CTA",
        plural: "Blog CTA Blocks",
    },
    fields: [
        headingField({ required: true }),
        subheadingField(),
        linkField({ name: "ctaLink", label: "CTA Link", required: true }),
        glowColorsField({ defaultColor: "magenta" }),
    ],
}
