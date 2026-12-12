import { buttonField } from "@/fields/buttonField"
import { grainientColorsField, heroBadgeFields } from "@/fields/heroFields"
import { imageField } from "@/fields/imageFields"
import { headingField, textsField } from "@/fields/textFields"
import { colorField } from "@mvriu5/payload-color-picker"
import type { Block } from "payload"

export const HeroBlock: Block = {
    slug: "hero",
    labels: {
        singular: "Hero",
        plural: "Hero Blocks",
    },
    fields: [
        ...heroBadgeFields(),
        headingField({ required: true }),
        {
            name: "centered",
            label: "Centered layout",
            type: "checkbox",
            defaultValue: false,
        },
        imageField(),
        colorField({
            name: "imageBackground",
            label: "Image Background",
            required: false,
            admin: {
                description: "CSS color shown behind the hero image, for example #13102d or rgb(19, 16, 45).",
            },
        }),
        grainientColorsField(),
        textsField(),
        buttonField(3),
    ],
}
