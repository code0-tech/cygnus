import { linkField } from "@/fields/linkField"
import { playgroundMediaFields } from "@/fields/playgroundMediaFields"
import type { Block } from "payload"

export const StandaloneBlock: Block = {
    slug: "standaloneCard",
    labels: {
        singular: "Standalone Card",
        plural: "Standalone Card Blocks",
    },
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
        {
            name: "showImageBorder",
            label: "Show Image Border",
            type: "checkbox",
            defaultValue: true,
        },
        {
            name: "bulletPoints",
            label: "Bullet Points",
            type: "text",
            required: false,
            hasMany: true,
            localized: true,
        },
        ...playgroundMediaFields(),
        {
            name: "imageFit",
            label: "Image Fit",
            type: "select",
            required: true,
            defaultValue: "cover",
            options: [
                { label: "Fill the area (crops the image)", value: "cover" },
                { label: "Fit inside the area (keeps the aspect ratio)", value: "contain" },
            ],
            admin: {
                condition: (_, siblingData) => siblingData?.mediaType !== "playground",
            },
        },
        linkField(),
    ],
}
