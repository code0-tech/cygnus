import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TYPE "public"."enum_pages_slug" ADD VALUE IF NOT EXISTS 'blog-details' AFTER 'blog';

        CREATE TABLE IF NOT EXISTS "pages_blocks_blog_cta" (
            "_order" integer NOT NULL,
            "_parent_id" integer NOT NULL,
            "_path" text NOT NULL,
            "_locale" "_locales" NOT NULL,
            "id" varchar PRIMARY KEY NOT NULL,
            "heading" varchar NOT NULL,
            "subheading" varchar,
            "cta_link_label" varchar NOT NULL,
            "cta_link_url" varchar NOT NULL,
            "block_name" varchar
        );
        DO $$ BEGIN
            ALTER TABLE "pages_blocks_blog_cta" ADD CONSTRAINT "pages_blocks_blog_cta_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        CREATE INDEX IF NOT EXISTS "pages_blocks_blog_cta_order_idx" ON "pages_blocks_blog_cta" USING btree ("_order");
        CREATE INDEX IF NOT EXISTS "pages_blocks_blog_cta_parent_id_idx" ON "pages_blocks_blog_cta" USING btree ("_parent_id");
        CREATE INDEX IF NOT EXISTS "pages_blocks_blog_cta_path_idx" ON "pages_blocks_blog_cta" USING btree ("_path");
        CREATE INDEX IF NOT EXISTS "pages_blocks_blog_cta_locale_idx" ON "pages_blocks_blog_cta" USING btree ("_locale");
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM "pages" WHERE "slug" = 'blog-details') THEN
                RAISE EXCEPTION 'Cannot roll back the blog-details page slug while blog-details page records exist.';
            END IF;
        END
        $$;

        DROP TABLE IF EXISTS "pages_blocks_blog_cta" CASCADE;

        ALTER TYPE "public"."enum_pages_slug" RENAME TO "enum_pages_slug_old";
        CREATE TYPE "public"."enum_pages_slug" AS ENUM(
            'main',
            'jobs',
            'blog',
            'features',
            'about-us',
            'legal-notice',
            'privacy',
            'terms',
            'contact',
            'actions',
            'action-details',
            'community-edition',
            'enterprise-edition',
            'pricing',
            'subscription'
        );
        ALTER TABLE "pages"
            ALTER COLUMN "slug" TYPE "public"."enum_pages_slug"
            USING "slug"::text::"public"."enum_pages_slug";
        DROP TYPE "public"."enum_pages_slug_old";
    `)
}
