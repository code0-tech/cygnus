import type { CollectionConfig } from "payload"

export const BlogCategories: CollectionConfig = {
    slug: "blog-categories",
    labels: {
        singular: "Blog Category",
        plural: "Blog Categories",
    },
    admin: {
        useAsTitle: "title",
        defaultColumns: ["title", "slug", "order", "updatedAt"],
    },
    defaultSort: "order",
    access: {
        read: () => true,
        create: ({ req }) => Boolean(req.user),
        update: ({ req }) => Boolean(req.user),
        delete: ({ req }) => Boolean(req.user),
    },
    fields: [
        {
            name: "title",
            type: "text",
            required: true,
            localized: true,
        },
        {
            name: "slug",
            type: "text",
            required: true,
            unique: true,
            index: true,
        },
        {
            name: "order",
            type: "number",
            admin: {
                description: "Optional manual sort order. Lower values appear first.",
            },
        },
    ],
}
