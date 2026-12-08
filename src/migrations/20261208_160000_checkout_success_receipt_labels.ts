import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "success_invoice_number_label" varchar;
        ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "success_purchase_date_label" varchar;
        ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "success_payment_method_label" varchar;
        ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "success_receipt_email_label" varchar;
        ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "success_next_billing_date_label" varchar;
        UPDATE "checkout_locales" SET
            "success_invoice_number_label" = COALESCE(
                NULLIF("success_invoice_number_label", ''),
                CASE WHEN "_locale" = 'de' THEN 'Rechnungsnummer' ELSE 'Invoice number' END
            ),
            "success_purchase_date_label" = COALESCE(
                NULLIF("success_purchase_date_label", ''),
                CASE WHEN "_locale" = 'de' THEN 'Datum' ELSE 'Date' END
            ),
            "success_payment_method_label" = COALESCE(
                NULLIF("success_payment_method_label", ''),
                CASE WHEN "_locale" = 'de' THEN 'Zahlungsart' ELSE 'Payment method' END
            ),
            "success_receipt_email_label" = COALESCE(
                NULLIF("success_receipt_email_label", ''),
                CASE WHEN "_locale" = 'de' THEN 'Beleg geht an' ELSE 'Receipt sent to' END
            ),
            "success_next_billing_date_label" = COALESCE(
                NULLIF("success_next_billing_date_label", ''),
                CASE WHEN "_locale" = 'de' THEN 'Nächste Abrechnung' ELSE 'Next billing date' END
            );
        ALTER TABLE "checkout_locales" ALTER COLUMN "success_invoice_number_label" SET NOT NULL;
        ALTER TABLE "checkout_locales" ALTER COLUMN "success_purchase_date_label" SET NOT NULL;
        ALTER TABLE "checkout_locales" ALTER COLUMN "success_payment_method_label" SET NOT NULL;
        ALTER TABLE "checkout_locales" ALTER COLUMN "success_receipt_email_label" SET NOT NULL;
        ALTER TABLE "checkout_locales" ALTER COLUMN "success_next_billing_date_label" SET NOT NULL;
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "success_invoice_number_label";
        ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "success_purchase_date_label";
        ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "success_payment_method_label";
        ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "success_receipt_email_label";
        ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "success_next_billing_date_label";
    `)
}
