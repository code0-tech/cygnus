import { iconField } from "@mvriu5/payload-icon-picker"
import { sectionFields } from "@/fields/sectionFields"
import { descriptionField, titleField } from "@/fields/textFields"
import type { Block } from "payload"

export const ListFeatureSection: Block = {
    slug: "listFeature",
    labels: {
        singular: "List Feature",
        plural: "List Features",
    },
    fields: [
        sectionFields({ includeLayout: false }),
        {
            name: "features",
            label: "Features",
            type: "array",
            required: false,
            minRows: 2,
            maxRows: 4,
            fields: [
                iconField({
                    name: "icon",
                    label: "Icon",
                    required: true,
                    placeholder: "Search icons",
                    noResultsLabel: "No icons found",
                    admin: {
                        position: "sidebar",
                    },
                }),
                titleField({ label: "Title" }),
                descriptionField({ label: "Description" }),
            ],
        },
    ],
}
