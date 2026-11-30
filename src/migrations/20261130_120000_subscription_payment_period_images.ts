import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "subscription_config" ADD COLUMN IF NOT EXISTS "payment_period_monthly_image_id" integer;
        ALTER TABLE "subscription_config" ADD COLUMN IF NOT EXISTS "payment_period_quarterly_image_id" integer;
        ALTER TABLE "subscription_config" ADD COLUMN IF NOT EXISTS "payment_period_yearly_image_id" integer;
        DO $$ BEGIN
            ALTER TABLE "subscription_config" ADD CONSTRAINT "subscription_config_payment_period_monthly_image_id_media_id_fk" FOREIGN KEY ("payment_period_monthly_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        DO $$ BEGIN
            ALTER TABLE "subscription_config" ADD CONSTRAINT "subscription_config_payment_period_quarterly_image_id_media_id_fk" FOREIGN KEY ("payment_period_quarterly_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        DO $$ BEGIN
            ALTER TABLE "subscription_config" ADD CONSTRAINT "subscription_config_payment_period_yearly_image_id_media_id_fk" FOREIGN KEY ("payment_period_yearly_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        CREATE INDEX IF NOT EXISTS "subscription_config_payment_period_payment_period_monthl_idx" ON "subscription_config" USING btree ("payment_period_monthly_image_id");
        CREATE INDEX IF NOT EXISTS "subscription_config_payment_period_payment_period_quarte_idx" ON "subscription_config" USING btree ("payment_period_quarterly_image_id");
        CREATE INDEX IF NOT EXISTS "subscription_config_payment_period_payment_period_yearly_idx" ON "subscription_config" USING btree ("payment_period_yearly_image_id");
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "subscription_config" DROP CONSTRAINT IF EXISTS "subscription_config_payment_period_monthly_image_id_media_id_fk";
        ALTER TABLE "subscription_config" DROP CONSTRAINT IF EXISTS "subscription_config_payment_period_quarterly_image_id_media_id_fk";
        ALTER TABLE "subscription_config" DROP CONSTRAINT IF EXISTS "subscription_config_payment_period_yearly_image_id_media_id_fk";
        DROP INDEX IF EXISTS "subscription_config_payment_period_payment_period_monthl_idx";
        DROP INDEX IF EXISTS "subscription_config_payment_period_payment_period_quarte_idx";
        DROP INDEX IF EXISTS "subscription_config_payment_period_payment_period_yearly_idx";
        ALTER TABLE "subscription_config" DROP COLUMN IF EXISTS "payment_period_monthly_image_id";
        ALTER TABLE "subscription_config" DROP COLUMN IF EXISTS "payment_period_quarterly_image_id";
        ALTER TABLE "subscription_config" DROP COLUMN IF EXISTS "payment_period_yearly_image_id";
    `)
}
