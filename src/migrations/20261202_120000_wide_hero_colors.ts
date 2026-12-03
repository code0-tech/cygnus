import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

// Renames the Wide Hero "shineColors" group to "colors" while keeping existing values.
// Guarded so it also works on databases where dev-mode schema push already created the new columns.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        DO $$
        DECLARE i int;
        BEGIN
            FOR i IN 1..3 LOOP
                IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pages_blocks_widehero' AND column_name = 'shine_colors_color' || i) THEN
                    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pages_blocks_widehero' AND column_name = 'colors_color' || i) THEN
                        EXECUTE format('UPDATE "pages_blocks_widehero" SET "colors_color%1$s" = COALESCE("colors_color%1$s", "shine_colors_color%1$s")', i);
                        EXECUTE format('ALTER TABLE "pages_blocks_widehero" DROP COLUMN "shine_colors_color%s"', i);
                    ELSE
                        EXECUTE format('ALTER TABLE "pages_blocks_widehero" RENAME COLUMN "shine_colors_color%1$s" TO "colors_color%1$s"', i);
                    END IF;
                END IF;
            END LOOP;
        END $$;
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        DO $$
        DECLARE i int;
        BEGIN
            FOR i IN 1..3 LOOP
                IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'pages_blocks_widehero' AND column_name = 'colors_color' || i) THEN
                    EXECUTE format('ALTER TABLE "pages_blocks_widehero" RENAME COLUMN "colors_color%1$s" TO "shine_colors_color%1$s"', i);
                END IF;
            END LOOP;
        END $$;
    `)
}
