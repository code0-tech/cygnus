import { sectionFields } from "@/fields/sectionFields"
import { SHOW_MORE_LABEL_DEFAULTS, uiLabelFields } from "@/fields/textFields"
import type { Block } from "payload"

export const ActionFunctionsBlock: Block = {
    slug: "actionFunctions",
    labels: { singular: "Action Functions", plural: "Action Functions Blocks" },
    fields: [sectionFields({ layoutDefaultValue: "left" }), ...uiLabelFields({ parametersLabel: "Parameters", ...SHOW_MORE_LABEL_DEFAULTS })],
}
