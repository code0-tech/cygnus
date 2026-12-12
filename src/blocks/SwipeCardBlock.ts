import { cardContentFields } from "@/fields/cardFields"
import { linkField } from "@/fields/linkField"
import { playgroundMediaFields } from "@/fields/playgroundMediaFields"
import { headingField, subheadingField } from "@/fields/textFields"
import type { Block } from "payload"

export const SwipeCardBlock: Block = {
    slug: "swipeCards",
    labels: {
        singular: "Swipe Cards",
        plural: "Swipe Cards Blocks",
    },
    fields: [
        headingField(),
        subheadingField({ type: "textarea" }),
        {
            name: "cards",
            label: "Cards",
            type: "array",
            required: true,
            fields: [...cardContentFields({ descriptionRequired: true }), ...playgroundMediaFields(), linkField()],
        },
    ],
}
