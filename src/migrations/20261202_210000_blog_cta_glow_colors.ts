import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

// Selectable glow colors for the blog CTA block. Blog CTAs without a selection keep the previous violet glow
// through the magenta fallback in BlogCtaSection.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        DO $$ BEGIN CREATE TYPE "public"."enum_pages_blocks_blog_cta_glow_colors" AS ENUM('pink', 'brand', 'aqua', 'blue', 'magenta', 'lime', 'yellow', 'neutral'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        CREATE TABLE IF NOT EXISTS "pages_blocks_blog_cta_glow_colors" (
            "order" integer NOT NULL,
            "parent_id" varchar NOT NULL,
            "value" "enum_pages_blocks_blog_cta_glow_colors",
            "locale" "_locales" NOT NULL,
            "id" serial PRIMARY KEY NOT NULL
        );
        DO $$ BEGIN
            ALTER TABLE "pages_blocks_blog_cta_glow_colors" ADD CONSTRAINT "pages_blocks_blog_cta_glow_colors_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages_blocks_blog_cta"("id") ON DELETE cascade ON UPDATE no action;
        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
        CREATE INDEX IF NOT EXISTS "pages_blocks_blog_cta_glow_colors_order_idx" ON "pages_blocks_blog_cta_glow_colors" USING btree ("order");
        CREATE INDEX IF NOT EXISTS "pages_blocks_blog_cta_glow_colors_parent_idx" ON "pages_blocks_blog_cta_glow_colors" USING btree ("parent_id");
        CREATE INDEX IF NOT EXISTS "pages_blocks_blog_cta_glow_colors_locale_idx" ON "pages_blocks_blog_cta_glow_colors" USING btree ("locale");
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        DROP TABLE IF EXISTS "pages_blocks_blog_cta_glow_colors" CASCADE;
        DROP TYPE IF EXISTS "public"."enum_pages_blocks_blog_cta_glow_colors";
    `)
}
