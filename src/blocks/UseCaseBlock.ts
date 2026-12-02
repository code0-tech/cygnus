import { linkField } from "@/fields/linkField"
import { playgroundMediaFields } from "@/fields/playgroundMediaFields"
import { sectionFields } from "@/fields/sectionFields"
import type { Block } from "payload"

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
            fields: [
                {
                    name: "title",
                    type: "text",
                    required: true,
                    localized: true,
                },
                {
                    name: "description",
                    type: "textarea",
                    required: false,
                    localized: true,
                },
                ...playgroundMediaFields(),
                linkField(),
            ],
        },
    ],
}
