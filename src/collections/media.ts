import { type CollectionConfig, ValidationError } from "payload"
import { MEDIA_UPLOAD_DIRECTORY } from "@/lib/actionModuleFile"

export const Media: CollectionConfig = {
    slug: "media",
    access: {
        read: () => true,
        create: ({ req }) => Boolean(req.user),
        update: ({ req }) => Boolean(req.user),
        delete: ({ req }) => Boolean(req.user),
    },
    admin: {
        useAsTitle: "filename",
        defaultColumns: ["filename", "alt", "mimeType", "createdAt"],
    },
    fields: [
        {
            name: "alt",
            type: "text",
            required: true,
        },
        {
            name: "href",
            type: "text",
            required: false,
        },
    ],
    upload: { staticDir: MEDIA_UPLOAD_DIRECTORY },
    hooks: {
        afterChange: [
            async ({ doc, operation, req }) => {
                if (operation === "update" && req.file) {
                    const { errors } = await req.payload.update({
                        collection: "actions",
                        where: { module: { equals: doc.id } },
                        data: { module: doc.id },
                        depth: 0,
                        req,
                    })
                    if (errors.length) {
                        throw new ValidationError({
                            errors: [{ path: "file", message: `Could not refresh the linked action metadata. ${errors[0].message}` }],
                        })
                    }
                }
                return doc
            },
        ],
    },
}
