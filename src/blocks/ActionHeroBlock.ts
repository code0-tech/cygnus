import { buttonField } from "@/fields/buttonField"
import { grainientColorsField, heroBadgeFields } from "@/fields/heroFields"
import { headingField, textsField } from "@/fields/textFields"
import type { Block } from "payload"

export const ActionHeroBlock: Block = {
    slug: "actionHero",
    labels: { singular: "Action Hero", plural: "Action Hero Blocks" },
    fields: [
        ...heroBadgeFields(),
        headingField({ description: "Use {} as a placeholder for the action title." }),
        grainientColorsField({
            overrides: {
                color1: {
                    label: "Fallback Color 1",
                    defaultValue: "#72f896",
                    admin: { description: "Used when the action module does not define brandColor1." },
                },
                color2: {
                    label: "Fallback Color 2",
                    defaultValue: "#7472f8",
                    admin: { description: "Used when the action module does not define brandColor2." },
                },
                color3: { defaultValue: "#13102d" },
                backgroundColor: { defaultValue: "#13102d" },
            },
        }),
        textsField(),
        buttonField(3),
    ],
}
