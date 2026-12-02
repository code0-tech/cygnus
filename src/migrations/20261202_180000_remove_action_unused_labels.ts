import { MigrateDownArgs, MigrateUpArgs, sql } from "@payloadcms/db-postgres"

// The action accordions no longer render these labels (#622), so the fields were removed from the blocks.
export async function up({ db }: MigrateUpArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "pages_blocks_action_functions" DROP COLUMN IF EXISTS "function_definition_label";
        ALTER TABLE "pages_blocks_action_events" DROP COLUMN IF EXISTS "flow_type_label";
    `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
    await db.execute(sql`
        ALTER TABLE "pages_blocks_action_functions" ADD COLUMN IF NOT EXISTS "function_definition_label" varchar DEFAULT 'FunctionDefinition' NOT NULL;
        ALTER TABLE "pages_blocks_action_events" ADD COLUMN IF NOT EXISTS "flow_type_label" varchar DEFAULT 'FlowType' NOT NULL;
    `)
}
