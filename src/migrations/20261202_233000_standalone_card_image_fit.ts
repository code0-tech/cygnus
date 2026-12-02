import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

// Like the scroll cards, the standalone card always shows its media on the right and offers an image fit option.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_standalone_card_image_fit" AS ENUM('cover', 'contain'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        ALTER TABLE "pages_blocks_standalone_card" ADD COLUMN IF NOT EXISTS "image_fit" "public"."enum_pages_blocks_standalone_card_image_fit" DEFAULT 'cover';

        ALTER TABLE "pages_blocks_standalone_card" DROP COLUMN IF EXISTS "section_layout";
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_standalone_card_section_layout";
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_standalone_card_section_layout" AS ENUM('imageRight', 'imageLeft', 'imageFullscreen', 'imageRightFullscreen', 'imageLeftFullscreen'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        ALTER TABLE "pages_blocks_standalone_card" ADD COLUMN IF NOT EXISTS "section_layout" "public"."enum_pages_blocks_standalone_card_section_layout" DEFAULT 'imageRight' NOT NULL;

        ALTER TABLE "pages_blocks_standalone_card" DROP COLUMN IF EXISTS "image_fit";
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_standalone_card_image_fit";
    `)
}
