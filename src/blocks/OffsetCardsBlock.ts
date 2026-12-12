import { cardContentFields } from "@/fields/cardFields"
import { imageMaskField, showImageBorderField } from "@/fields/imageFields"
import { linkField } from "@/fields/linkField"
import { playgroundMediaFields } from "@/fields/playgroundMediaFields"
import { sectionFields } from "@/fields/sectionFields"
import { bulletPointsField } from "@/fields/textFields"
import type { Block } from "payload"

export const OffsetCardsBlock: Block = {
    slug: "offsetCards",
    labels: {
        singular: "Offset Cards",
        plural: "Offset Cards Blocks",
    },
    fields: [
        sectionFields({
            additionalFieldsAfterLayout: [
                {
                    name: "cardPlacement",
                    label: "Card Placement",
                    type: "select",
                    required: true,
                    defaultValue: "alternate",
                    options: [
                        { label: "Alternate", value: "alternate" },
                        { label: "Right", value: "right" },
                        { label: "Left", value: "left" },
                    ],
                },
            ],
        }),
        {
            name: "cards",
            label: "Cards",
            type: "array",
            required: true,
            fields: [
                {
                    name: "label",
                    type: "text",
                    required: true,
                    localized: true,
                },
                ...cardContentFields({ descriptionRequired: true }),
                ...playgroundMediaFields(),
                showImageBorderField(),
                imageMaskField("mask"),
                bulletPointsField(),
                linkField(),
            ],
        },
    ],
}
