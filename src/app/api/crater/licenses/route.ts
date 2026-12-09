import { craterJson, withCraterSession } from "@/lib/crater/api.server"
import { hasCraterSessionCookie, setCraterSessionCookie } from "@/lib/crater/session.server"
import { loadLicenseDashboardData } from "@/lib/licenses/dashboard.server"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export const GET = withCraterSession({ log: "Crater license dashboard error", error: "Could not load license dashboard data from Crater.", rateLimit: "dashboard" }, async (request, token) => {
    const result = await loadLicenseDashboardData(new URL(request.url), token)
    if ("error" in result) return craterJson({ error: result.error }, result.status)
    const response = craterJson(result.data)
    // Rewriting an existing cookie here would drop the Max-Age it got from the session's expiresAt at login,
    // so only a token supplied through the Authorization header is persisted.
    return hasCraterSessionCookie(request) ? response : setCraterSessionCookie(response, token)
})
