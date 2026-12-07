import { sectionFields } from "@/fields/sectionFields"
import type { Block } from "payload"

export const ActionPreviewBlock: Block = {
    slug: "actionPreview",
    labels: { singular: "Action Preview", plural: "Action Previews" },
    fields: [
        sectionFields({
            headingDefaultValue: "**Connect the tools** \\n you already use.",
            descriptionDefaultValue: "Pick from a growing library of actions and plug them into your flows in seconds.",
            layoutDefaultValue: "actionsRight",
            layoutOptions: [
                { label: "Actions right", value: "actionsRight" },
                { label: "Actions left", value: "actionsLeft" },
            ],
        }),
        {
            name: "display",
            label: "Display",
            type: "select",
            required: true,
            defaultValue: "wall",
            options: [
                { label: "Wall (scrolling columns)", value: "wall" },
                { label: "Tilted (3D grid)", value: "tilted" },
                { label: "Spotlight (one featured action)", value: "spotlight" },
            ],
        },
        {
            name: "actions",
            label: "Actions",
            type: "relationship",
            relationTo: "actions",
            hasMany: true,
            admin: {
                description: "Shown in this order. Leave empty to show the newest actions.",
            },
        },
        {
            name: "maxActions",
            label: "Max Actions",
            type: "number",
            required: true,
            defaultValue: 12,
            min: 3,
            max: 30,
            admin: {
                description: "Upper limit of actions shown in the preview.",
            },
        },
        {
            type: "collapsible",
            label: "Spotlight Labels",
            admin: {
                condition: (_, siblingData) => siblingData?.display === "spotlight",
            },
            fields: [
                { name: "viewActionLabel", type: "text", required: true, localized: true, defaultValue: "View action" },
                { name: "allActionsLabel", type: "text", required: true, localized: true, defaultValue: "All actions" },
            ],
        },
    ],
}
