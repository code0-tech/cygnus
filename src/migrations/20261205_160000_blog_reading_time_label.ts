import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

// Reading time label of the blog cards, "{minutes}" is replaced with the estimated reading time.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "pages_blocks_blog" ADD COLUMN IF NOT EXISTS "reading_time_label" varchar DEFAULT '{minutes} min read' NOT NULL;
        UPDATE "pages_blocks_blog" SET "reading_time_label" = '{minutes} Min. Lesezeit' WHERE "_locale" = 'de';
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "pages_blocks_blog" DROP COLUMN IF EXISTS "reading_time_label";
    `)
}
