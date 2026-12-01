import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "pages_blocks_scroll_cards"
            ADD COLUMN IF NOT EXISTS "section_heading" varchar,
            ADD COLUMN IF NOT EXISTS "section_description" varchar,
            ADD COLUMN IF NOT EXISTS "section_link_button_label" varchar,
            ADD COLUMN IF NOT EXISTS "section_link_button_url" varchar;

        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_scroll_cards_items_image_fit" AS ENUM('cover', 'contain'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        ALTER TABLE "pages_blocks_scroll_cards_items" ADD COLUMN IF NOT EXISTS "image_fit" "public"."enum_pages_blocks_scroll_cards_items_image_fit" DEFAULT 'cover';

        ALTER TABLE "pages_blocks_scroll_cards_items"
            DROP COLUMN IF EXISTS "section_layout",
            DROP COLUMN IF EXISTS "gradient",
            DROP COLUMN IF EXISTS "gradient_direction";
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_scroll_cards_items_section_layout";
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_scroll_cards_items_gradient";
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_scroll_cards_items_gradient_direction";
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_scroll_cards_items_section_layout" AS ENUM('imageRight', 'imageLeft', 'imageFullscreen', 'imageRightFullscreen', 'imageLeftFullscreen'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_scroll_cards_items_gradient" AS ENUM('blue', 'yellow', 'pink', 'aqua', 'brand', 'lime', 'magenta', 'neutral'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_scroll_cards_items_gradient_direction" AS ENUM('topLeft', 'topRight', 'bottomLeft', 'bottomRight'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        ALTER TABLE "pages_blocks_scroll_cards_items"
            ADD COLUMN IF NOT EXISTS "section_layout" "public"."enum_pages_blocks_scroll_cards_items_section_layout" DEFAULT 'imageRight' NOT NULL,
            ADD COLUMN IF NOT EXISTS "gradient" "public"."enum_pages_blocks_scroll_cards_items_gradient" DEFAULT 'blue',
            ADD COLUMN IF NOT EXISTS "gradient_direction" "public"."enum_pages_blocks_scroll_cards_items_gradient_direction" DEFAULT 'topLeft';

        ALTER TABLE "pages_blocks_scroll_cards_items" DROP COLUMN IF EXISTS "image_fit";
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_scroll_cards_items_image_fit";

        ALTER TABLE "pages_blocks_scroll_cards"
            DROP COLUMN IF EXISTS "section_heading",
            DROP COLUMN IF EXISTS "section_description",
            DROP COLUMN IF EXISTS "section_link_button_label",
            DROP COLUMN IF EXISTS "section_link_button_url";
    `)
}
