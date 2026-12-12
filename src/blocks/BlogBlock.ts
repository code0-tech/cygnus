import { uiLabelField } from "@/fields/textFields"
import type { Block } from "payload"

export const BlogBlock: Block = {
    slug: "blog",
    labels: {
        singular: "Blog",
        plural: "Blog Blocks",
    },
    fields: [
        uiLabelField("allCategoriesLabel", "All", { label: "All categories label" }),
        uiLabelField("recentPostsLabel", "Recent posts", { label: "Recent posts label" }),
        uiLabelField("readingTimeLabel", "{minutes} min read", {
            label: "Reading time label",
            description: "{minutes} is replaced with the estimated reading time.",
        }),
        uiLabelField("noPostsLabel", "No blog posts available.", { label: "No posts label" }),
        uiLabelField("loadMoreLabel", "Load more", { label: "Load more label" }),
        uiLabelField("loadingLabel", "Loading...", { label: "Loading label" }),
    ],
}
