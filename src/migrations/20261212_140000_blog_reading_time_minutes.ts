import { type MigrateDownArgs, type MigrateUpArgs, sql } from "@payloadcms/db-postgres"
import { backfillBlogReadingTimes } from "../lib/blogReadingTimeBackfill"

// Stores the reading time per locale, so blog lists no longer need to load the article content to calculate it.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "blog_locales" ADD COLUMN IF NOT EXISTS "reading_time_minutes" numeric;
    `)

    await backfillBlogReadingTimes(db)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "blog_locales" DROP COLUMN IF EXISTS "reading_time_minutes";
    `)
}
