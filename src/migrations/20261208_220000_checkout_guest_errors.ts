import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "checkout_login_locales" ADD COLUMN IF NOT EXISTS "guest_creation_error_message" varchar;
        ALTER TABLE "checkout_login_locales" ADD COLUMN IF NOT EXISTS "invalid_email_message" varchar;
        ALTER TABLE "checkout_login_locales" ADD COLUMN IF NOT EXISTS "rate_limit_error_message" varchar;

        UPDATE "checkout_login_locales" SET
            "invalid_email_message" = COALESCE(NULLIF("invalid_email_message", ''), CASE WHEN "_locale" = 'de'
                THEN 'Bitte gib eine gültige E-Mail-Adresse ein.'
                ELSE 'Please enter a valid email address.' END),
            "guest_creation_error_message" = COALESCE(NULLIF("guest_creation_error_message", ''), CASE WHEN "_locale" = 'de'
                THEN 'Dein Gastkonto konnte nicht erstellt werden. Bitte versuche es später erneut.'
                ELSE 'Your guest account could not be created. Please try again later.' END),
            "rate_limit_error_message" = COALESCE(NULLIF("rate_limit_error_message", ''), CASE WHEN "_locale" = 'de'
                THEN 'Zu viele Versuche. Bitte warte einen Moment und versuche es erneut.'
                ELSE 'Too many attempts. Please wait a moment and try again.' END);

        ALTER TABLE "checkout_login_locales" ALTER COLUMN "invalid_email_message" SET NOT NULL;
        ALTER TABLE "checkout_login_locales" ALTER COLUMN "guest_creation_error_message" SET NOT NULL;
        ALTER TABLE "checkout_login_locales" ALTER COLUMN "rate_limit_error_message" SET NOT NULL;
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "checkout_login_locales" DROP COLUMN IF EXISTS "invalid_email_message";
        ALTER TABLE "checkout_login_locales" DROP COLUMN IF EXISTS "guest_creation_error_message";
        ALTER TABLE "checkout_login_locales" DROP COLUMN IF EXISTS "rate_limit_error_message";
    `)
}