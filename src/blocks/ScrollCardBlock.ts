import { mediaCardFields } from "@/fields/cardFields"
import { sectionFields } from "@/fields/sectionFields"
import type { Block } from "payload"

export const ScrollCardBlock: Block = {
    slug: "scrollCards",
    labels: {
        singular: "Scroll Cards",
        plural: "Scroll Cards Blocks",
    },
    fields: [
        sectionFields({ includeLayout: false }),
        {
            name: "items",
            label: "Items",
            type: "array",
            required: true,
            fields: mediaCardFields(),
        },
    ],
}
