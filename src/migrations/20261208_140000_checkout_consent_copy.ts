import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

const LONG_EN =
    "I expressly request that Code0 begins providing the service before the withdrawal period ends. I acknowledge that if I withdraw, I must pay a pro-rata amount for the service provided up to that point."
const LONG_DE =
    "Ich verlange ausdrücklich, dass Code0 vor Ablauf der Widerrufsfrist mit der Leistung beginnt. Mir ist bekannt, dass ich bei einem Widerruf für die bis dahin erbrachte Leistung einen anteiligen Betrag zahlen muss."
const SHORT_EN = "I want Code0 to start right away. If I withdraw, I pay pro rata for the service provided until then."
const SHORT_DE = "Code0 soll sofort starten. Bei einem Widerruf zahle ich anteilig für die bis dahin erbrachte Leistung."

// Only the seeded withdrawal wording is replaced; a text an editor already changed in the CMS is kept.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "checkout_locales" ADD COLUMN IF NOT EXISTS "form_consent_required_message" varchar;
        UPDATE "checkout_locales" SET
            "form_consent_required_message" = COALESCE(
                NULLIF("form_consent_required_message", ''),
                CASE WHEN "_locale" = 'de' THEN 'Bitte bestätige, um fortzufahren.' ELSE 'Please confirm to continue.' END
            );
        ALTER TABLE "checkout_locales" ALTER COLUMN "form_consent_required_message" SET NOT NULL;
    `)
    await db.execute(sql`
        UPDATE "checkout_locales" SET "form_withdrawal_consent_text" = ${SHORT_DE} WHERE "_locale" = 'de' AND "form_withdrawal_consent_text" = ${LONG_DE};
    `)
    await db.execute(sql`
        UPDATE "checkout_locales" SET "form_withdrawal_consent_text" = ${SHORT_EN} WHERE "_locale" <> 'de' AND "form_withdrawal_consent_text" = ${LONG_EN};
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "checkout_locales" DROP COLUMN IF EXISTS "form_consent_required_message";
    `)
    await db.execute(sql`
        UPDATE "checkout_locales" SET "form_withdrawal_consent_text" = ${LONG_DE} WHERE "_locale" = 'de' AND "form_withdrawal_consent_text" = ${SHORT_DE};
    `)
    await db.execute(sql`
        UPDATE "checkout_locales" SET "form_withdrawal_consent_text" = ${LONG_EN} WHERE "_locale" <> 'de' AND "form_withdrawal_consent_text" = ${SHORT_EN};
    `)
}
