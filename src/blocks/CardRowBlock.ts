import { cardContentFields } from "@/fields/cardFields"
import { linkField } from "@/fields/linkField"
import { playgroundMediaFields } from "@/fields/playgroundMediaFields"
import { sectionFields } from "@/fields/sectionFields"
import type { Block } from "payload"

export const CardRowBlock: Block = {
    slug: "cardRow",
    labels: {
        singular: "Card Row",
        plural: "Card Rows",
    },
    fields: [
        sectionFields(),
        {
            name: "cards",
            label: "Cards",
            type: "array",
            required: false,
            fields: [...cardContentFields(), linkField(), ...playgroundMediaFields()],
        },
    ],
}
