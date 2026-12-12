import { mediaCardFields } from "@/fields/cardFields"
import type { Block } from "payload"

export const StandaloneBlock: Block = {
    slug: "standaloneCard",
    labels: {
        singular: "Standalone Card",
        plural: "Standalone Card Blocks",
    },
    fields: mediaCardFields(),
}
