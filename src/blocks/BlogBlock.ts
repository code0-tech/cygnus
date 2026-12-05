import type { Block } from "payload"

export const BlogBlock: Block = {
    slug: "blog",
    labels: {
        singular: "Blog",
        plural: "Blog Blocks",
    },
    fields: [
        {
            name: "allCategoriesLabel",
            label: "All categories label",
            type: "text",
            required: true,
            localized: true,
            defaultValue: "All",
        },
        {
            name: "recentPostsLabel",
            label: "Recent posts label",
            type: "text",
            required: true,
            localized: true,
            defaultValue: "Recent posts",
        },
        {
            name: "readingTimeLabel",
            label: "Reading time label",
            type: "text",
            required: true,
            localized: true,
            defaultValue: "{minutes} min read",
            admin: {
                description: "{minutes} is replaced with the estimated reading time.",
            },
        },
        {
            name: "noPostsLabel",
            label: "No posts label",
            type: "text",
            required: true,
            localized: true,
            defaultValue: "No blog posts available.",
        },
        {
            name: "loadMoreLabel",
            label: "Load more label",
            type: "text",
            required: true,
            localized: true,
            defaultValue: "Load more",
        },
        {
            name: "loadingLabel",
            label: "Loading label",
            type: "text",
            required: true,
            localized: true,
            defaultValue: "Loading...",
        },
    ],
}
