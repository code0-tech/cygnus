import type { TextField } from "payload"

interface IconFieldOptions {
    admin?: Omit<NonNullable<TextField["admin"]>, "components">
    label?: string
    name?: string
    noResultsLabel?: string
    placeholder?: string
    required?: boolean
}

/**
 * Text field storing an icon value such as `tabler:IconCube`, edited with the admin icon picker. The picker loads its
 * catalog on demand, so the field config carries no icon data.
 */
export function iconField({ admin, label = "Icon", name = "icon", noResultsLabel = "No icons found", placeholder = "Search icons", required = false }: IconFieldOptions = {}): TextField {
    return {
        name,
        label,
        type: "text",
        required,
        admin: {
            ...admin,
            components: {
                Field: {
                    path: "/components/admin/IconPickerField.tsx#IconPickerField",
                    clientProps: { noResultsLabel, placeholder },
                },
            },
        },
    }
}
