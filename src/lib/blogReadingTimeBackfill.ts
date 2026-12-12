import { sql } from "@payloadcms/db-postgres"

type SQL = ReturnType<typeof sql>
import { getReadingTimeMinutes } from "./readingTime"

interface SqlExecutor {
    execute: (query: SQL) => Promise<{ rows: unknown[] }>
}

type MissingReadingTime = {
    id: number
    content: unknown
}

/**
 * Stores the reading time for every blog locale that has none yet, e.g. posts written before the column existed or
 * databases whose schema was pushed in development without running the migration. Returns the number of filled rows.
 */
export async function backfillBlogReadingTimes(db: SqlExecutor): Promise<number> {
    const { rows } = await db.execute(sql`
        SELECT "id", "content" FROM "blog_locales" WHERE "reading_time_minutes" IS NULL ORDER BY "id"
    `)

    for (const row of rows as MissingReadingTime[]) {
        await db.execute(sql`
            UPDATE "blog_locales" SET "reading_time_minutes" = ${getReadingTimeMinutes(row.content)} WHERE "id" = ${row.id}
        `)
    }

    return rows.length
}
