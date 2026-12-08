import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

const DEFAULT_TERMS_VERSION = "2026-11-01"

export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "form_terms_version" varchar`)
    await db.execute(sql`UPDATE "checkout_locales" SET "form_terms_version" = COALESCE(NULLIF("form_terms_version", ''), ${DEFAULT_TERMS_VERSION})`)
    await db.execute(sql`ALTER TABLE "checkout_locales" ALTER COLUMN "form_terms_version" SET NOT NULL`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "form_terms_version";`)
}
