import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_use_case_items_media_type" AS ENUM('image', 'playground'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

        CREATE TABLE IF NOT EXISTS "pages_blocks_use_case" (
            "_order" integer NOT NULL,
            "_parent_id" integer NOT NULL,
            "_path" text NOT NULL,
            "_locale" "_locales" NOT NULL,
            "id" varchar PRIMARY KEY NOT NULL,
            "section_heading" varchar,
            "section_description" varchar,
            "section_link_button_label" varchar,
            "section_link_button_url" varchar,
            "block_name" varchar
        );

        CREATE TABLE IF NOT EXISTS "pages_blocks_use_case_items" (
            "_order" integer NOT NULL,
            "_parent_id" varchar NOT NULL,
            "_locale" "_locales" NOT NULL,
            "id" varchar PRIMARY KEY NOT NULL,
            "title" varchar NOT NULL,
            "description" varchar,
            "media_type" "public"."enum_pages_blocks_use_case_items_media_type" DEFAULT 'image' NOT NULL,
            "image_id" integer,
            "playground_url" varchar,
            "link_label" varchar,
            "link_url" varchar
        );

        DO $$ BEGIN
            ALTER TABLE "pages_blocks_use_case" ADD CONSTRAINT "pages_blocks_use_case_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        DO $$ BEGIN
            ALTER TABLE "pages_blocks_use_case_items" ADD CONSTRAINT "pages_blocks_use_case_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_use_case"("id") ON DELETE cascade ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        DO $$ BEGIN
            ALTER TABLE "pages_blocks_use_case_items" ADD CONSTRAINT "pages_blocks_use_case_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;

        CREATE INDEX IF NOT EXISTS "pages_blocks_use_case_order_idx" ON "pages_blocks_use_case" USING btree ("_order");
        CREATE INDEX IF NOT EXISTS "pages_blocks_use_case_parent_id_idx" ON "pages_blocks_use_case" USING btree ("_parent_id");
        CREATE INDEX IF NOT EXISTS "pages_blocks_use_case_path_idx" ON "pages_blocks_use_case" USING btree ("_path");
        CREATE INDEX IF NOT EXISTS "pages_blocks_use_case_locale_idx" ON "pages_blocks_use_case" USING btree ("_locale");
        CREATE INDEX IF NOT EXISTS "pages_blocks_use_case_items_order_idx" ON "pages_blocks_use_case_items" USING btree ("_order");
        CREATE INDEX IF NOT EXISTS "pages_blocks_use_case_items_parent_id_idx" ON "pages_blocks_use_case_items" USING btree ("_parent_id");
        CREATE INDEX IF NOT EXISTS "pages_blocks_use_case_items_locale_idx" ON "pages_blocks_use_case_items" USING btree ("_locale");
        CREATE INDEX IF NOT EXISTS "pages_blocks_use_case_items_image_idx" ON "pages_blocks_use_case_items" USING btree ("image_id");
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        DROP TABLE IF EXISTS "pages_blocks_use_case_items" CASCADE;
        DROP TABLE IF EXISTS "pages_blocks_use_case" CASCADE;
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_use_case_items_media_type";
    `)
}
