import assert from "node:assert/strict"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { PgDialect } from "@payloadcms/db-postgres/drizzle/pg-core"
import { up } from "@/migrations/20261212_120000_action_metadata"

test("backfills missing uploads by identifier and still reads standalone modules", async (t) => {
    const cwd = process.cwd()
    const root = await mkdtemp(join(tmpdir(), "cygnus-actions-"))
    t.after(async () => {
        process.chdir(cwd)
        await rm(root, { recursive: true })
    })
    process.chdir(root)
    await mkdir(".next/standalone/media", { recursive: true })
    await writeFile(".next/standalone/media/present.json", JSON.stringify({ identifier: "module-slug" }))

    const rows = [
        { id: 2, identifier: "stored", module_id: 62, filename: "module.json", tags: ["AI"] },
        { id: 3, identifier: "other", module_id: 63, filename: "present.json", tags: null },
    ]
    const warnings: string[] = []
    const updates: unknown[][] = []
    const dialect = new PgDialect()
    const args = {
        payload: { logger: { warn: (message: string) => warnings.push(message) } },
        db: {
            execute(query: Parameters<PgDialect["sqlToQuery"]>[0]) {
                const { sql, params } = dialect.sqlToQuery(query)
                if (sql.includes('UPDATE "actions"')) updates.push(params)
                return { rows }
            },
        },
    } as unknown as Parameters<typeof up>[0]

    await up(args)
    assert.equal(warnings.length, 1)
    assert.match(warnings[0], /media 62 .*action 2/)
    assert.deepEqual(updates[0].slice(0, 2), ["stored", "stored"])
    assert.ok(updates[0].includes("stored AI stored stored"))
    assert.equal(updates[1][0], "module-slug")

    await writeFile(".next/standalone/media/module.json", "{")
    await assert.rejects(up(args), /Could not backfill action 2 from media 62/)
})
