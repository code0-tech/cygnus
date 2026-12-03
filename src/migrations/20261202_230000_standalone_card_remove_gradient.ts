import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

// The standalone card uses the Pictor surface like the scroll cards, so its corner gradient fields were removed.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "pages_blocks_standalone_card"
            DROP COLUMN IF EXISTS "gradient",
            DROP COLUMN IF EXISTS "gradient_direction";
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_standalone_card_gradient";
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_standalone_card_gradient_direction";
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_standalone_card_gradient" AS ENUM('blue', 'yellow', 'pink', 'aqua', 'brand', 'lime', 'magenta', 'neutral'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_standalone_card_gradient_direction" AS ENUM('topLeft', 'topRight', 'bottomLeft', 'bottomRight'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        ALTER TABLE "pages_blocks_standalone_card"
            ADD COLUMN IF NOT EXISTS "gradient" "public"."enum_pages_blocks_standalone_card_gradient" DEFAULT 'blue',
            ADD COLUMN IF NOT EXISTS "gradient_direction" "public"."enum_pages_blocks_standalone_card_gradient_direction" DEFAULT 'topLeft';
    `)
}
