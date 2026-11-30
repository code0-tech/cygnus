import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "pages_blocks_faq" DROP COLUMN IF EXISTS "section_layout";
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_faq_section_layout";
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_faq_section_layout" AS ENUM('center', 'left'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        ALTER TABLE "pages_blocks_faq" ADD COLUMN IF NOT EXISTS "section_layout" "public"."enum_pages_blocks_faq_section_layout" DEFAULT 'center' NOT NULL;
    `)
}
