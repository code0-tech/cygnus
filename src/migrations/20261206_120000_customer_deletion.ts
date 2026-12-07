import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

type LocalizedColumn = { table: string; column: string; en: string; de: string }

// Copy of the customer deletion in the customer edit dialog.
const COLUMNS: LocalizedColumn[] = [
    { table: "license_dialogs_locales", column: "editor_delete_customer_label", en: "Delete customer", de: "Kunden löschen" },
    {
        table: "license_dialogs_locales",
        column: "editor_delete_customer_description",
        en: "Permanently deletes this customer and its billing details. This cannot be undone.",
        de: "Löscht diesen Kunden und seine Rechnungsdaten dauerhaft. Das kann nicht rückgängig gemacht werden.",
    },
    { table: "license_dialogs_locales", column: "editor_delete_customer_confirm_label", en: "Delete permanently", de: "Endgültig löschen" },
    { table: "license_toasts_locales", column: "customer_deleted_title", en: "Customer deleted", de: "Kunde gelöscht" },
    {
        table: "license_toasts_locales",
        column: "customer_deleted_description",
        en: "The customer and its billing details were deleted.",
        de: "Der Kunde und seine Rechnungsdaten wurden gelöscht.",
    },
    { table: "errors_locales", column: "customer_delete", en: "The customer could not be deleted.", de: "Der Kunde konnte nicht gelöscht werden." },
]

export async function up({ db }: MigrateUpArgs): Promise<void> {
    // IF NOT EXISTS / COALESCE: local databases may already have an empty column from Payload's dev schema push.
    // One statement per call: Postgres refuses bound parameters in a multi-statement query.
    for (const { table, column, en, de } of COLUMNS) {
        await db.execute(sql`ALTER TABLE ${sql.identifier(table)} ADD COLUMN IF NOT EXISTS ${sql.identifier(column)} varchar`)
        await db.execute(sql`
            UPDATE ${sql.identifier(table)} SET
                ${sql.identifier(column)} = COALESCE(
                    NULLIF(${sql.identifier(column)}, ''),
                    CASE WHEN "_locale" = 'de' THEN ${de}::varchar ELSE ${en}::varchar END
                )
        `)
        await db.execute(sql`ALTER TABLE ${sql.identifier(table)} ALTER COLUMN ${sql.identifier(column)} SET NOT NULL`)
    }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    for (const { table, column } of COLUMNS) {
        await db.execute(sql`
            ALTER TABLE ${sql.identifier(table)} DROP COLUMN IF EXISTS ${sql.identifier(column)};
        `)
    }
}
