import { linkField } from "@/fields/linkField"
import { playgroundMediaFields } from "@/fields/playgroundMediaFields"
import { sectionFields } from "@/fields/sectionFields"
import type { Block } from "payload"

/** The use case tabs show at most this many items; the admin does not allow more. */
export const USE_CASE_MAX_ITEMS = 3

/*
 * Text limits so all three tabs fit beside the media without scrolling. Derived from the narrowest tab column
 * (~300px at a 1024px viewport): about 25 title characters per line (2 lines shown) and 36 description characters per
 * line (3 lines shown). The tabs also clamp to these line counts, so longer legacy text never breaks the layout.
 */
export const USE_CASE_TITLE_MAX_LENGTH = 50
export const USE_CASE_DESCRIPTION_MAX_LENGTH = 110

export const UseCaseBlock: Block = {
    slug: "useCase",
    labels: {
        singular: "Use Case",
        plural: "Use Case Blocks",
    },
    fields: [
        sectionFields({ includeLayout: false }),
        {
            name: "items",
            label: "Use Cases",
            type: "array",
            required: true,
            minRows: 1,
            maxRows: USE_CASE_MAX_ITEMS,
            fields: [
                {
                    name: "title",
                    type: "text",
                    required: true,
                    localized: true,
                    maxLength: USE_CASE_TITLE_MAX_LENGTH,
                    admin: { description: `Max. ${USE_CASE_TITLE_MAX_LENGTH} characters (shown on up to 2 lines).` },
                },
                {
                    name: "description",
                    type: "textarea",
                    required: false,
                    localized: true,
                    maxLength: USE_CASE_DESCRIPTION_MAX_LENGTH,
                    admin: { description: `Max. ${USE_CASE_DESCRIPTION_MAX_LENGTH} characters (shown on up to 3 lines, only for the selected use case).` },
                },
                ...playgroundMediaFields(),
                linkField(),
            ],
        },
    ],
}
