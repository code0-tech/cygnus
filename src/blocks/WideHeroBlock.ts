import { buttonField } from "@/fields/buttonField"
import { grainientColorsField, heroBadgeFields } from "@/fields/heroFields"
import { imageField, imageMaskField, showImageBorderField } from "@/fields/imageFields"
import { headingField, textsField } from "@/fields/textFields"
import type { Block } from "payload"

export const WideHeroBlock: Block = {
    slug: "widehero",
    labels: {
        singular: "Wide Hero",
        plural: "Wide Hero Blocks",
    },
    fields: [
        ...heroBadgeFields(),
        headingField({ required: true }),
        imageField(),
        showImageBorderField(),
        imageMaskField("mask"),
        grainientColorsField({
            name: "colors",
            label: "Colors",
            colors: ["color1", "color2", "color3"],
            description: "Grainient colors of the image frame. Defaults to #6ee7a0, #3b5bdb and #5b3fd6 when left empty.",
        }),
        textsField(),
        buttonField(3),
    ],
}
