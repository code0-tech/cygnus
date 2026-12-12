import { lexicalEditor } from "@payloadcms/richtext-lexical"
import { sanitizeLexicalUploadValues } from "@/lib/sanitizeLexicalUploadValues"
import { validatePlaygroundUrl } from "@/fields/playgroundMediaFields"
import { withReadingTime } from "@/lib/readingTime"
import type { CollectionConfig } from "payload"

export const Blog: CollectionConfig = {
    slug: "blog",
    admin: {
        useAsTitle: "title",
        defaultColumns: ["title", "category", "isPinned", "slug", "updatedAt"],
    },
    hooks: {
        beforeChange: [
            // Lists only load the stored reading time, never the article content. The content is localized,
            // so the value is stored per locale for the locale being written.
            ({ data }) => (data ? withReadingTime(data) : data),
            async ({ data, operation, originalDoc, req }) => {
                if (!data?.isPinned) {
                    return data
                }

                const currentDocId = operation === "update" ? originalDoc?.id : undefined
                const pinnedPosts = await req.payload.find({
                    collection: "blog",
                    where: currentDocId
                        ? {
                              and: [{ isPinned: { equals: true } }, { id: { not_equals: currentDocId } }],
                          }
                        : { isPinned: { equals: true } },
                    pagination: false,
                    limit: 1000,
                    depth: 0,
                    overrideAccess: true,
                })

                await Promise.all(
                    pinnedPosts.docs.map((post) =>
                        req.payload.update({
                            collection: "blog",
                            id: post.id,
                            data: { isPinned: false },
                            depth: 0,
                            overrideAccess: true,
                        })
                    )
                )

                return data
            },
        ],
    },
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
            name: "isPinned",
            label: "Pin this post",
            type: "checkbox",
            defaultValue: false,
            index: true,
        },
        {
            name: "category",
            type: "relationship",
            relationTo: "blog-categories",
            index: true,
        },
        {
            name: "author",
            type: "relationship",
            relationTo: "team-members",
            required: true,
        },
        {
            name: "content",
            type: "richText",
            required: true,
            localized: true,
            hooks: {
                afterRead: [({ value }) => sanitizeLexicalUploadValues(value)],
                beforeChange: [({ value }) => sanitizeLexicalUploadValues(value)],
            },
        },
        {
            name: "readingTimeMinutes",
            label: "Reading time (minutes)",
            type: "number",
            localized: true,
            min: 1,
            admin: {
                position: "sidebar",
                readOnly: true,
                description: "Calculated from the content on save.",
            },
        },
        {
            name: "shortDescription",
            type: "textarea",
            localized: true,
        },
        {
            name: "heroImage",
            type: "upload",
            relationTo: "media",
            admin: {
                condition: (_, siblingData) => siblingData?.heroMediaType !== "playground",
            },
        },
        {
            name: "heroMediaType",
            label: "Hero Media Type",
            type: "select",
            defaultValue: "image",
            options: [
                { label: "Image", value: "image" },
                { label: "Playground", value: "playground" },
            ],
        },
        {
            name: "heroPlaygroundUrl",
            label: "Playground URL",
            type: "text",
            admin: {
                condition: (_, siblingData) => siblingData?.heroMediaType === "playground",
            },
            validate: (value: string | null | undefined, { siblingData }: { siblingData: unknown }) =>
                validatePlaygroundUrl(value, { mediaType: siblingData && typeof siblingData === "object" && "heroMediaType" in siblingData ? siblingData.heroMediaType : "image" }),
        },
    ],
}
