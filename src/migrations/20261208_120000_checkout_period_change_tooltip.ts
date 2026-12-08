import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "form_payment_period_locked_tooltip" varchar;
        UPDATE "checkout_locales" SET
            "form_payment_period_locked_tooltip" = COALESCE(
                NULLIF("form_payment_period_locked_tooltip", ''),
                CASE WHEN "_locale" = 'de' THEN 'Zurück zu Billing, um den Zeitraum zu ändern.' ELSE 'Return to Billing to change the period.' END
            );
        ALTER TABLE "checkout_locales" ALTER COLUMN "form_payment_period_locked_tooltip" SET NOT NULL;
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "form_payment_period_locked_tooltip";
    `)
}
