import { actionSearchText, extractActionMetadata } from "@/lib/actionExtraction"
import { readActionModuleFile } from "@/lib/actionModuleFile"
import { type CollectionConfig, type Field, ValidationError } from "payload"

const metadataFields = [
    { name: "slug", type: "text", required: true, unique: true },
    { name: "title", type: "text", required: true },
    { name: "description", type: "textarea" },
    { name: "author", type: "text" },
    { name: "version", type: "text" },
    { name: "icon", type: "text" },
    { name: "brandColor1", type: "text" },
    { name: "brandColor2", type: "text" },
    { name: "functions", type: "json" },
    { name: "events", type: "json" },
    { name: "searchText", type: "textarea", required: true },
] satisfies Field[]

export const Actions: CollectionConfig = {
    slug: "actions",
    admin: {
        useAsTitle: "identifier",
        defaultColumns: ["identifier", "module", "tags", "updatedAt"],
    },
    access: {
        read: () => true,
        create: ({ req }) => Boolean(req.user),
        update: ({ req }) => Boolean(req.user),
        delete: ({ req }) => Boolean(req.user),
    },
    hooks: {
        beforeValidate: [
            async ({ data, originalDoc, req }) => {
                if (!data) return data

                const identifier = data.identifier ?? originalDoc?.identifier
                const module = data.module === undefined ? originalDoc?.module : data.module
                if (!identifier || !module) return data

                const moduleId = typeof module === "object" ? module.id : module
                let json: unknown
                try {
                    const media = await req.payload.findByID({ collection: "media", id: moduleId, depth: 0, req })
                    json = await readActionModuleFile(media.filename)
                } catch {
                    throw new ValidationError({
                        errors: [{ path: "module", message: "Select an uploaded module containing a valid JSON object." }],
                    })
                }

                const metadata = extractActionMetadata(json, identifier)
                const tags = data.tags === undefined ? originalDoc?.tags : data.tags
                return { ...data, ...metadata, searchText: actionSearchText(metadata, identifier, Array.isArray(tags) ? tags : []) }
            },
        ],
    },
    fields: [
        {
            name: "identifier",
            type: "text",
            required: true,
            unique: true,
            index: true,
        },
        {
            name: "module",
            type: "upload",
            relationTo: "media",
            required: true,
        },
        {
            name: "tags",
            type: "select",
            hasMany: true,
            options: [
                { label: "AI", value: "AI" },
                { label: "Analytics", value: "Analytics" },
                { label: "Communication", value: "Communication" },
                { label: "Cybersecurity", value: "Cybersecurity" },
                { label: "Data & Storage", value: "Data & Storage" },
                { label: "Developer Tools", value: "Developer Tools" },
                { label: "Development", value: "Development" },
                { label: "Finance & Accounting", value: "Finance & Accounting" },
                { label: "HITL", value: "HITL" },
                { label: "Marketing", value: "Marketing" },
                { label: "Miscellaneous", value: "Miscellaneous" },
                { label: "Productivity", value: "Productivity" },
                { label: "Sales", value: "Sales" },
                { label: "Utility", value: "Utility" },
            ],
        },
        {
            name: "references",
            type: "relationship",
            relationTo: "actions",
            hasMany: true,
        },
        ...metadataFields.map((field) => ({ ...field, admin: { hidden: true } })),
    ],
}
