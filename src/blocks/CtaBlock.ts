import { glowColorsField } from "@/fields/glowColorsField"
import { linkField } from "@/fields/linkField"
import { headingField, subheadingField } from "@/fields/textFields"
import type { Block } from "payload"

export const CtaBlock: Block = {
    slug: "cta",
    labels: {
        singular: "CTA",
        plural: "CTA Blocks",
    },
    fields: [
        headingField({ required: true }),
        subheadingField({ required: true }),
        linkField({ name: "ctaLink", label: "CTA Link", required: true }),
        glowColorsField({ defaultColor: "pink" }),
    ],
}
