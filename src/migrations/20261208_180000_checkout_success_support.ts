import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "success_support_text" varchar;
        ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "success_support_email" varchar;
        UPDATE "checkout_locales" SET
            "success_support_text" = COALESCE(
                NULLIF("success_support_text", ''),
                CASE WHEN "_locale" = 'de' THEN 'Fragen?' ELSE 'Questions?' END
            ),
            "success_support_email" = COALESCE(NULLIF("success_support_email", ''), 'support@codezero.build');
        ALTER TABLE "checkout_locales" ALTER COLUMN "success_support_text" SET NOT NULL;
        ALTER TABLE "checkout_locales" ALTER COLUMN "success_support_email" SET NOT NULL;
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "success_support_text";
        ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "success_support_email";
    `)
}
