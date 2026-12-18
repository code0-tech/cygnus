import { type MigrateDownArgs, type MigrateUpArgs, sql } from "@payloadcms/db-postgres"
import { actionSearchText, extractActionMetadata } from "../lib/actionExtraction"
import { MEDIA_UPLOAD_DIRECTORY, readActionModuleFile } from "../lib/actionModuleFile"

type ExistingAction = {
    id: number
    identifier: string
    module_id: number | null
    filename: string | null
    tags: string[] | null
}

async function readExistingModule(filename: string | null) {
    for (const directory of [MEDIA_UPLOAD_DIRECTORY, ".next/standalone/media"]) {
        try {
            return await readActionModuleFile(filename, directory)
        } catch (error) {
            if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") throw error
        }
    }
    return null
}

export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "actions"
            ADD COLUMN "slug" varchar,
            ADD COLUMN "title" varchar,
            ADD COLUMN "description" varchar,
            ADD COLUMN "author" varchar,
            ADD COLUMN "version" varchar,
            ADD COLUMN "icon" varchar,
            ADD COLUMN "brand_color1" varchar,
            ADD COLUMN "brand_color2" varchar,
            ADD COLUMN "functions" jsonb,
            ADD COLUMN "events" jsonb,
            ADD COLUMN "search_text" varchar;
    `)

    const { rows } = await db.execute<ExistingAction>(sql`
        SELECT actions.id, actions.identifier, actions.module_id, media.filename,
            (SELECT array_agg(tags.value::text ORDER BY tags."order")
             FROM actions_tags tags WHERE tags.parent_id = actions.id) AS tags
        FROM actions LEFT JOIN media ON media.id = actions.module_id
        ORDER BY actions.id
    `)
    const slugOwners = new Map<string, number>()

    for (const action of rows) {
        let json: unknown = null
        if (action.module_id !== null) {
            try {
                json = await readExistingModule(action.filename)
            } catch (cause) {
                throw new Error(`Could not backfill action ${action.id} from media ${action.module_id} (${action.filename ?? "missing filename"}).`, { cause })
            }
            if (json === null) {
                payload.logger.warn(`Missing file for media ${action.module_id} (${action.filename}). Using fallback metadata for action ${action.id}.`)
            }
        }

        const metadata = extractActionMetadata(json, action.identifier || `action-${action.id}`)
        const slugOwner = slugOwners.get(metadata.slug)
        if (slugOwner !== undefined) {
            throw new Error(`Actions ${slugOwner} and ${action.id} have the same module slug "${metadata.slug}".`)
        }
        slugOwners.set(metadata.slug, action.id)

        await db.execute(sql`
            UPDATE "actions" SET
                "slug" = ${metadata.slug},
                "title" = ${metadata.title},
                "description" = ${metadata.description},
                "author" = ${metadata.author},
                "version" = ${metadata.version},
                "icon" = ${metadata.icon},
                "brand_color1" = ${metadata.brandColor1},
                "brand_color2" = ${metadata.brandColor2},
                "functions" = ${JSON.stringify(metadata.functions)}::jsonb,
                "events" = ${JSON.stringify(metadata.events)}::jsonb,
                "search_text" = ${actionSearchText(metadata, action.identifier, action.tags)}
            WHERE "id" = ${action.id}
        `)
    }

    await db.execute(sql`
        ALTER TABLE "actions"
            ALTER COLUMN "slug" SET NOT NULL,
            ALTER COLUMN "title" SET NOT NULL,
            ALTER COLUMN "search_text" SET NOT NULL;
        CREATE UNIQUE INDEX "actions_slug_idx" ON "actions" ("slug");
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "actions"
            DROP COLUMN "slug",
            DROP COLUMN "title",
            DROP COLUMN "description",
            DROP COLUMN "author",
            DROP COLUMN "version",
            DROP COLUMN "icon",
            DROP COLUMN "brand_color1",
            DROP COLUMN "brand_color2",
            DROP COLUMN "functions",
            DROP COLUMN "events",
            DROP COLUMN "search_text";
    `)
}
