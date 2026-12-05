import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

// Blog posts can be assigned a category that is managed in its own collection. The four default categories are seeded
// here; editors can rename, reorder or add categories in the admin afterwards.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        CREATE TABLE IF NOT EXISTS "blog_categories" (
            "id" serial PRIMARY KEY NOT NULL,
            "slug" varchar NOT NULL,
            "order" numeric,
            "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
            "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
        );

        CREATE TABLE IF NOT EXISTS "blog_categories_locales" (
            "title" varchar NOT NULL,
            "id" serial PRIMARY KEY NOT NULL,
            "_locale" "public"."_locales" NOT NULL,
            "_parent_id" integer NOT NULL
        );

        DO $$ BEGIN
            ALTER TABLE "blog_categories_locales" ADD CONSTRAINT "blog_categories_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."blog_categories"("id") ON DELETE cascade ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;

        CREATE UNIQUE INDEX IF NOT EXISTS "blog_categories_slug_idx" ON "blog_categories" USING btree ("slug");
        CREATE INDEX IF NOT EXISTS "blog_categories_updated_at_idx" ON "blog_categories" USING btree ("updated_at");
        CREATE INDEX IF NOT EXISTS "blog_categories_created_at_idx" ON "blog_categories" USING btree ("created_at");
        CREATE UNIQUE INDEX IF NOT EXISTS "blog_categories_locales_locale_parent_id_unique" ON "blog_categories_locales" USING btree ("_locale","_parent_id");

        ALTER TABLE "blog" ADD COLUMN IF NOT EXISTS "category_id" integer;
        DO $$ BEGIN
            ALTER TABLE "blog" ADD CONSTRAINT "blog_category_id_blog_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."blog_categories"("id") ON DELETE set null ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
        CREATE INDEX IF NOT EXISTS "blog_category_idx" ON "blog" USING btree ("category_id");

        ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "blog_categories_id" integer;
        DO $$ BEGIN
            ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_blog_categories_fk" FOREIGN KEY ("blog_categories_id") REFERENCES "public"."blog_categories"("id") ON DELETE cascade ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
        CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_blog_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("blog_categories_id");

        ALTER TABLE "pages_blocks_blog" ADD COLUMN IF NOT EXISTS "all_categories_label" varchar DEFAULT 'All' NOT NULL;
        UPDATE "pages_blocks_blog" SET "all_categories_label" = 'Alle' WHERE "_locale" = 'de';
    `)

    await db.execute(sql`
        WITH defaults ("slug", "order", "title_en", "title_de") AS (
            VALUES
                ('product', 1, 'Product', 'Produkt'),
                ('development', 2, 'Development', 'Entwicklung'),
                ('news', 3, 'News', 'News'),
                ('security', 4, 'Security', 'Sicherheit')
        ),
        inserted AS (
            INSERT INTO "blog_categories" ("slug", "order")
            SELECT "slug", "order" FROM defaults
            ON CONFLICT ("slug") DO NOTHING
            RETURNING "id", "slug"
        )
        INSERT INTO "blog_categories_locales" ("title", "_locale", "_parent_id")
        SELECT d."title_en", 'en'::"public"."_locales", i."id" FROM inserted i JOIN defaults d ON d."slug" = i."slug"
        UNION ALL
        SELECT d."title_de", 'de'::"public"."_locales", i."id" FROM inserted i JOIN defaults d ON d."slug" = i."slug";
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "pages_blocks_blog" DROP COLUMN IF EXISTS "all_categories_label";

        ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_blog_categories_fk";
        DROP INDEX IF EXISTS "payload_locked_documents_rels_blog_categories_id_idx";
        ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "blog_categories_id";

        ALTER TABLE "blog" DROP CONSTRAINT IF EXISTS "blog_category_id_blog_categories_id_fk";
        DROP INDEX IF EXISTS "blog_category_idx";
        ALTER TABLE "blog" DROP COLUMN IF EXISTS "category_id";

        DROP TABLE IF EXISTS "blog_categories_locales" CASCADE;
        DROP TABLE IF EXISTS "blog_categories" CASCADE;
    `)
}
