import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

// Action Preview block: a section with text on one side and a moving wall of selected actions on the other.
// Its "actions" field is the first hasMany relationship on pages, so Payload's pages_rels table is created here too.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_action_preview_section_layout" AS ENUM('actionsRight', 'actionsLeft'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_action_preview_display" AS ENUM('wall', 'tilted', 'spotlight'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

        CREATE TABLE IF NOT EXISTS "pages_blocks_action_preview" (
            "_order" integer NOT NULL,
            "_parent_id" integer NOT NULL,
            "_path" text NOT NULL,
            "_locale" "public"."_locales" NOT NULL,
            "id" varchar PRIMARY KEY NOT NULL,
            "section_heading" varchar DEFAULT '**Connect the tools** \\n you already use.',
            "section_layout" "public"."enum_pages_blocks_action_preview_section_layout" DEFAULT 'actionsRight' NOT NULL,
            "section_description" varchar DEFAULT 'Pick from a growing library of actions and plug them into your flows in seconds.',
            "section_link_button_label" varchar,
            "section_link_button_url" varchar,
            "max_actions" numeric DEFAULT 12 NOT NULL,
            "block_name" varchar
        );

        -- Separate from CREATE TABLE so databases where the dev server already pushed an earlier version of the table
        -- still get these columns.
        ALTER TABLE "pages_blocks_action_preview" ADD COLUMN IF NOT EXISTS "display" "public"."enum_pages_blocks_action_preview_display" DEFAULT 'wall' NOT NULL;
        ALTER TABLE "pages_blocks_action_preview" ADD COLUMN IF NOT EXISTS "view_action_label" varchar DEFAULT 'View action' NOT NULL;
        ALTER TABLE "pages_blocks_action_preview" ADD COLUMN IF NOT EXISTS "all_actions_label" varchar DEFAULT 'All actions' NOT NULL;

        CREATE TABLE IF NOT EXISTS "pages_rels" (
            "id" serial PRIMARY KEY NOT NULL,
            "order" integer,
            "parent_id" integer NOT NULL,
            "path" varchar NOT NULL,
            "locale" "public"."_locales",
            "actions_id" integer
        );

        DO $$ BEGIN
            ALTER TABLE "pages_blocks_action_preview" ADD CONSTRAINT "pages_blocks_action_preview_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        DO $$ BEGIN
            ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        DO $$ BEGIN
            ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_actions_fk" FOREIGN KEY ("actions_id") REFERENCES "public"."actions"("id") ON DELETE cascade ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;

        CREATE INDEX IF NOT EXISTS "pages_blocks_action_preview_order_idx" ON "pages_blocks_action_preview" USING btree ("_order");
        CREATE INDEX IF NOT EXISTS "pages_blocks_action_preview_parent_id_idx" ON "pages_blocks_action_preview" USING btree ("_parent_id");
        CREATE INDEX IF NOT EXISTS "pages_blocks_action_preview_path_idx" ON "pages_blocks_action_preview" USING btree ("_path");
        CREATE INDEX IF NOT EXISTS "pages_blocks_action_preview_locale_idx" ON "pages_blocks_action_preview" USING btree ("_locale");
        CREATE INDEX IF NOT EXISTS "pages_rels_order_idx" ON "pages_rels" USING btree ("order");
        CREATE INDEX IF NOT EXISTS "pages_rels_parent_idx" ON "pages_rels" USING btree ("parent_id");
        CREATE INDEX IF NOT EXISTS "pages_rels_path_idx" ON "pages_rels" USING btree ("path");
        CREATE INDEX IF NOT EXISTS "pages_rels_locale_idx" ON "pages_rels" USING btree ("locale");
        CREATE INDEX IF NOT EXISTS "pages_rels_actions_id_idx" ON "pages_rels" USING btree ("actions_id","locale");
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        DROP TABLE IF EXISTS "pages_rels" CASCADE;
        DROP TABLE IF EXISTS "pages_blocks_action_preview" CASCADE;
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_action_preview_section_layout";
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_action_preview_display";
    `)
}
