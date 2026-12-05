import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

// The blog block's "view other blog posts" label now titles the recent posts row next to the category filter.
// Custom texts are kept; only the old default texts are replaced with the new ones.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "pages_blocks_blog" RENAME COLUMN "view_other_blogs_label" TO "recent_posts_label";
        ALTER TABLE "pages_blocks_blog" ALTER COLUMN "recent_posts_label" SET DEFAULT 'Recent posts';
        UPDATE "pages_blocks_blog" SET "recent_posts_label" = 'Recent posts' WHERE "recent_posts_label" = 'View other blog posts';
        UPDATE "pages_blocks_blog" SET "recent_posts_label" = 'Neueste Beiträge' WHERE "recent_posts_label" = 'Weitere Blogbeiträge';
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        UPDATE "pages_blocks_blog" SET "recent_posts_label" = 'View other blog posts' WHERE "recent_posts_label" = 'Recent posts';
        UPDATE "pages_blocks_blog" SET "recent_posts_label" = 'Weitere Blogbeiträge' WHERE "recent_posts_label" = 'Neueste Beiträge';
        ALTER TABLE "pages_blocks_blog" ALTER COLUMN "recent_posts_label" SET DEFAULT 'View other blog posts';
        ALTER TABLE "pages_blocks_blog" RENAME COLUMN "recent_posts_label" TO "view_other_blogs_label";
    `)
}
