import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "login_guest_creation_error_message" varchar`)
    await db.execute(sql`ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "login_invalid_email_message" varchar`)
    await db.execute(sql`ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "login_rate_limit_error_message" varchar`)

    await db.execute(sql`
        UPDATE "checkout_locales" SET
            "login_invalid_email_message" = COALESCE(NULLIF("login_invalid_email_message", ''), CASE WHEN "_locale" = 'de'
                THEN 'Bitte gib eine gültige E-Mail-Adresse ein.'
                ELSE 'Please enter a valid email address.' END),
            "login_guest_creation_error_message" = COALESCE(NULLIF("login_guest_creation_error_message", ''), CASE WHEN "_locale" = 'de'
                THEN 'Dein Gastkonto konnte nicht erstellt werden. Bitte versuche es später erneut.'
                ELSE 'Your guest account could not be created. Please try again later.' END),
            "login_rate_limit_error_message" = COALESCE(NULLIF("login_rate_limit_error_message", ''), CASE WHEN "_locale" = 'de'
                THEN 'Zu viele Versuche. Bitte warte einen Moment und versuche es erneut.'
                ELSE 'Too many attempts. Please wait a moment and try again.' END)
    `)

    await db.execute(sql`ALTER TABLE "checkout_locales" ALTER COLUMN "login_invalid_email_message" SET NOT NULL`)
    await db.execute(sql`ALTER TABLE "checkout_locales" ALTER COLUMN "login_guest_creation_error_message" SET NOT NULL`)
    await db.execute(sql`ALTER TABLE "checkout_locales" ALTER COLUMN "login_rate_limit_error_message" SET NOT NULL`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "login_invalid_email_message"`)
    await db.execute(sql`ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "login_guest_creation_error_message"`)
    await db.execute(sql`ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "login_rate_limit_error_message"`)
}
