import { readFile } from "node:fs/promises"
import { join } from "node:path"

export const MEDIA_UPLOAD_DIRECTORY = "media"

export async function readActionModuleFile(filename: string | null | undefined, directory = MEDIA_UPLOAD_DIRECTORY): Promise<Record<string, unknown>> {
    if (!filename || filename === "." || filename === ".." || /[:/\\]/.test(filename)) {
        throw new Error("The action module has no valid upload filename.")
    }

    const json: unknown = JSON.parse(await readFile(join(directory, filename), "utf8"))
    if (!json || typeof json !== "object" || Array.isArray(json)) {
        throw new Error("The action module must be a JSON object.")
    }

    return json as Record<string, unknown>
}
