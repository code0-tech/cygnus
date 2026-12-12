import { sectionFields } from "@/fields/sectionFields"
import { SHOW_MORE_LABEL_DEFAULTS, uiLabelFields } from "@/fields/textFields"
import type { Block } from "payload"

export const ActionEventsBlock: Block = {
    slug: "actionEvents",
    labels: { singular: "Action Events", plural: "Action Events Blocks" },
    fields: [sectionFields({ layoutDefaultValue: "left" }), ...uiLabelFields({ settingsLabel: "Settings", ...SHOW_MORE_LABEL_DEFAULTS })],
}
