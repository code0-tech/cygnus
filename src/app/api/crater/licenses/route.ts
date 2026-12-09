import { craterJson, withCraterSession } from "@/lib/crater/api.server"
import { loadLicenseDashboardData } from "@/lib/licenses/dashboard.server"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export const GET = withCraterSession({ log: "Crater license dashboard error", error: "Could not load license dashboard data from Crater.", rateLimit: "dashboard" }, async (request, token) => {
    const result = await loadLicenseDashboardData(new URL(request.url), token)
    if ("error" in result) return craterJson({ error: result.error }, result.status)
    // The session cookie is only ever set by the login callback, together with the session's expiresAt.
    // A read must neither rewrite it (dropping that Max-Age) nor turn an Authorization header token into a cookie.
    return craterJson(result.data)
})
