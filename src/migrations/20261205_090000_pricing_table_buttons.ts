import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

const PACKAGES = ["pro", "max", "custom"] as const
const LISTS = ["features", "missing"] as const

// The pricing table is driven by the comparison categories, so the per-plan feature lists and the leftover card fields
// (what's included text, card title color, highlighted card color) are gone. Each plan keeps only its button, which now
// has a default so new and existing pricing blocks show a call to action, and can use the brand button variant.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    for (const pkg of PACKAGES) {
        for (const list of LISTS) {
            await db.execute(sql.raw(`DROP TABLE IF EXISTS "pages_blocks_pricing_${pkg}_${list}" CASCADE;`))
        }
    }

    await db.execute(sql`
        ALTER TABLE "pages_blocks_pricing" DROP COLUMN IF EXISTS "whats_included_text";
        ALTER TABLE "pages_blocks_pricing" DROP COLUMN IF EXISTS "title_color";
        ALTER TABLE "pages_blocks_pricing" DROP COLUMN IF EXISTS "highlighted_card_color";
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_pricing_highlighted_card_color";

        ALTER TYPE "public"."enum_pages_blocks_pricing_pro_button_variant" ADD VALUE IF NOT EXISTS 'brand';
        ALTER TYPE "public"."enum_pages_blocks_pricing_max_button_variant" ADD VALUE IF NOT EXISTS 'brand';
        ALTER TYPE "public"."enum_pages_blocks_pricing_custom_button_variant" ADD VALUE IF NOT EXISTS 'brand';

        ALTER TABLE "pages_blocks_pricing" ALTER COLUMN "pro_button_label" SET DEFAULT 'Get Pro';
        ALTER TABLE "pages_blocks_pricing" ALTER COLUMN "pro_button_url" SET DEFAULT '/subscription';
        ALTER TABLE "pages_blocks_pricing" ALTER COLUMN "max_button_label" SET DEFAULT 'Get Max';
        ALTER TABLE "pages_blocks_pricing" ALTER COLUMN "max_button_url" SET DEFAULT '/subscription';
        ALTER TABLE "pages_blocks_pricing" ALTER COLUMN "custom_button_label" SET DEFAULT 'Contact sales';
        ALTER TABLE "pages_blocks_pricing" ALTER COLUMN "custom_button_url" SET DEFAULT '/contact';

        UPDATE "pages_blocks_pricing" SET "pro_button_label" = 'Get Pro' WHERE COALESCE(TRIM("pro_button_label"), '') = '';
        UPDATE "pages_blocks_pricing" SET "pro_button_url" = '/subscription' WHERE COALESCE(TRIM("pro_button_url"), '') = '';
        UPDATE "pages_blocks_pricing" SET "max_button_label" = 'Get Max' WHERE COALESCE(TRIM("max_button_label"), '') = '';
        UPDATE "pages_blocks_pricing" SET "max_button_url" = '/subscription' WHERE COALESCE(TRIM("max_button_url"), '') = '';
        UPDATE "pages_blocks_pricing" SET "custom_button_label" = 'Contact sales' WHERE COALESCE(TRIM("custom_button_label"), '') = '';
        UPDATE "pages_blocks_pricing" SET "custom_button_url" = '/contact' WHERE COALESCE(TRIM("custom_button_url"), '') = '';
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    // Postgres cannot drop a single enum value; switch "brand" buttons back to "normal" and leave the value in the enums.
    await db.execute(sql`
        UPDATE "pages_blocks_pricing" SET "pro_button_variant" = 'normal' WHERE "pro_button_variant" = 'brand';
        UPDATE "pages_blocks_pricing" SET "max_button_variant" = 'normal' WHERE "max_button_variant" = 'brand';
        UPDATE "pages_blocks_pricing" SET "custom_button_variant" = 'normal' WHERE "custom_button_variant" = 'brand';
        ALTER TABLE "pages_blocks_pricing" ALTER COLUMN "pro_button_label" DROP DEFAULT;
        ALTER TABLE "pages_blocks_pricing" ALTER COLUMN "pro_button_url" DROP DEFAULT;
        ALTER TABLE "pages_blocks_pricing" ALTER COLUMN "max_button_label" DROP DEFAULT;
        ALTER TABLE "pages_blocks_pricing" ALTER COLUMN "max_button_url" DROP DEFAULT;
        ALTER TABLE "pages_blocks_pricing" ALTER COLUMN "custom_button_label" DROP DEFAULT;
        ALTER TABLE "pages_blocks_pricing" ALTER COLUMN "custom_button_url" DROP DEFAULT;

        ALTER TABLE "pages_blocks_pricing" ADD COLUMN IF NOT EXISTS "whats_included_text" varchar DEFAULT 'What''s included';
        ALTER TABLE "pages_blocks_pricing" ADD COLUMN IF NOT EXISTS "title_color" varchar;
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_pricing_highlighted_card_color" AS ENUM('brand', 'pink', 'yellow', 'aqua', 'blue', 'lime', 'magenta'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        ALTER TABLE "pages_blocks_pricing" ADD COLUMN IF NOT EXISTS "highlighted_card_color" "public"."enum_pages_blocks_pricing_highlighted_card_color";
    `)

    // Recreates the feature list tables empty; their former content is not restored.
    for (const pkg of PACKAGES) {
        for (const list of LISTS) {
            const table = `pages_blocks_pricing_${pkg}_${list}`
            await db.execute(
                sql.raw(`
                    CREATE TABLE IF NOT EXISTS "${table}" (
                        "_order" integer NOT NULL,
                        "_parent_id" varchar NOT NULL,
                        "_locale" "_locales" NOT NULL,
                        "id" varchar PRIMARY KEY NOT NULL,
                        "text" varchar NOT NULL
                    );
                    ALTER TABLE "${table}" ADD CONSTRAINT "${table}_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_pricing"("id") ON DELETE cascade;
                    CREATE INDEX IF NOT EXISTS "${table}_order_idx" ON "${table}" ("_order");
                    CREATE INDEX IF NOT EXISTS "${table}_parent_id_idx" ON "${table}" ("_parent_id");
                    CREATE INDEX IF NOT EXISTS "${table}_locale_idx" ON "${table}" ("_locale");
                `)
            )
        }
    }
}
