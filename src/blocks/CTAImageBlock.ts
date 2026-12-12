import { buttonField } from "@/fields/buttonField"
import { imageMaskField, showImageBorderField } from "@/fields/imageFields"
import { playgroundMediaFields } from "@/fields/playgroundMediaFields"
import { textsField, titleField } from "@/fields/textFields"
import type { Block } from "payload"

export const CTAImageBlock: Block = {
    slug: "ctaImage",
    labels: {
        singular: "CTA Image",
        plural: "CTA Image Blocks",
    },
    fields: [
        titleField(),
        textsField(),
        buttonField(3),
        ...playgroundMediaFields(),
        {
            name: "showCard",
            label: "Show Card",
            type: "checkbox",
            defaultValue: true,
        },
        showImageBorderField(),
        imageMaskField("imageMask"),
    ],
}
