import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

// The Bento block (feature and runtime bentos) was removed from the pages layout together with its components.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        DROP TABLE IF EXISTS "pages_blocks_bento" CASCADE;
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_bento_section_layout";
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_bento_variant";
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_bento_section_layout" AS ENUM('center', 'left'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_bento_variant" AS ENUM('feature', 'runtime'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        CREATE TABLE IF NOT EXISTS "pages_blocks_bento" (
            "_order" integer NOT NULL,
            "_parent_id" integer NOT NULL,
            "_path" text NOT NULL,
            "_locale" "_locales" NOT NULL,
            "id" varchar PRIMARY KEY NOT NULL,
            "section_heading" varchar,
            "section_layout" "enum_pages_blocks_bento_section_layout" DEFAULT 'center' NOT NULL,
            "section_description" varchar,
            "section_link_button_label" varchar,
            "section_link_button_url" varchar,
            "variant" "enum_pages_blocks_bento_variant" DEFAULT 'feature' NOT NULL,
            "feature_content_projects_title" varchar,
            "feature_content_projects_description" varchar,
            "feature_content_projects_link_label" varchar,
            "feature_content_projects_link_url" varchar,
            "feature_content_role_system_title" varchar,
            "feature_content_role_system_description" varchar,
            "feature_content_role_system_link_label" varchar,
            "feature_content_role_system_link_url" varchar,
            "feature_content_organizations_title" varchar,
            "feature_content_organizations_description" varchar,
            "feature_content_organizations_link_label" varchar,
            "feature_content_organizations_link_url" varchar,
            "feature_content_member_management_title" varchar,
            "feature_content_member_management_description" varchar,
            "feature_content_member_management_link_label" varchar,
            "feature_content_member_management_link_url" varchar,
            "runtime_content_nodes_title" varchar,
            "runtime_content_nodes_description" varchar,
            "runtime_content_nodes_link_label" varchar,
            "runtime_content_nodes_link_url" varchar,
            "runtime_content_suggestion_menu_title" varchar,
            "runtime_content_suggestion_menu_description" varchar,
            "runtime_content_suggestion_menu_link_label" varchar,
            "runtime_content_suggestion_menu_link_url" varchar,
            "runtime_content_action_list_title" varchar,
            "runtime_content_action_list_description" varchar,
            "runtime_content_action_list_link_label" varchar,
            "runtime_content_action_list_link_url" varchar,
            "runtime_content_runtime_types_title" varchar,
            "runtime_content_runtime_types_description" varchar,
            "runtime_content_runtime_types_link_label" varchar,
            "runtime_content_runtime_types_link_url" varchar,
            "block_name" varchar
        );
        DO $$ BEGIN
            ALTER TABLE "pages_blocks_bento" ADD CONSTRAINT "pages_blocks_bento_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        CREATE INDEX IF NOT EXISTS "pages_blocks_bento_order_idx" ON "pages_blocks_bento" USING btree ("_order");
        CREATE INDEX IF NOT EXISTS "pages_blocks_bento_parent_id_idx" ON "pages_blocks_bento" USING btree ("_parent_id");
        CREATE INDEX IF NOT EXISTS "pages_blocks_bento_path_idx" ON "pages_blocks_bento" USING btree ("_path");
        CREATE INDEX IF NOT EXISTS "pages_blocks_bento_locale_idx" ON "pages_blocks_bento" USING btree ("_locale");
    `)
}
