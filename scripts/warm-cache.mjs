// Warms the Next.js page cache right after a deploy.
//
// generateStaticParams() returns [] because no database is available at build time, so every page is rendered on the
// first request after a deploy. This script requests each URL from the sitemaps once, so that first request comes from
// here instead of a visitor waiting on Payload and Postgres.
//
// It runs in the background next to the server (see docker-entrypoint.sh) and never fails the container: every error is
// logged and skipped. Requests go to the local server, not the public domain from the sitemap, so they work before
// DNS or the reverse proxy point at the new container and never leave the machine.
//
// Environment:
//   CACHE_WARMUP_DISABLED=true    skip warming
//   CACHE_WARMUP_ORIGIN           server to request, default http://<HOSTNAME>:<PORT> like the standalone server binds
//   CACHE_WARMUP_CONCURRENCY      parallel requests, default 4
//   CACHE_WARMUP_STARTUP_TIMEOUT  seconds to wait for the server to answer, default 120

import { pathToFileURL } from "node:url"

const SITEMAP_PATHS = ["/sitemap.xml", "/server-sitemap.xml"]
const REQUEST_TIMEOUT_MS = 60_000
const READY_POLL_INTERVAL_MS = 1_000

/**
 * All <loc> values of a sitemap, with XML entities decoded.
 * @param {string} xml
 * @returns {string[]}
 */
export function extractSitemapLocations(xml) {
    return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((match) =>
        match[1]
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&quot;/g, '"')
            .replace(/&apos;/g, "'")
            .replace(/&amp;/g, "&")
    )
}

/**
 * Maps sitemap URLs onto the local origin, keeping path and query. Duplicates and unparsable entries are dropped.
 * @param {string[]} locations
 * @param {string} origin
 * @returns {string[]}
 */
export function toLocalUrls(locations, origin) {
    const urls = new Set()

    for (const location of locations) {
        let parsed
        try {
            parsed = new URL(location)
        } catch {
            continue
        }
        urls.add(new URL(`${parsed.pathname}${parsed.search}`, origin).toString())
    }

    return [...urls]
}

/**
 * The origin the standalone server listens on: it binds to HOSTNAME (default 0.0.0.0) and PORT (default 3000).
 * @param {Record<string, string | undefined>} env
 */
export function resolveWarmupOrigin(env) {
    const configured = env.CACHE_WARMUP_ORIGIN?.trim()
    if (configured) return new URL(configured).origin

    const hostname = env.HOSTNAME?.trim() || "0.0.0.0"
    const host = hostname === "0.0.0.0" || hostname === "::" ? "127.0.0.1" : hostname
    const port = Number.parseInt(env.PORT ?? "", 10) || 3000
    return `http://${host.includes(":") ? `[${host}]` : host}:${port}`
}

/** @param {string | undefined} value @param {number} fallback */
function positiveInt(value, fallback) {
    const parsed = Number.parseInt(value ?? "", 10)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** @param {unknown} error */
function describeError(error) {
    if (error instanceof Error) return error.cause instanceof Error ? `${error.message} (${error.cause.message})` : error.message
    return String(error)
}

/**
 * Waits until the server answers any HTTP response.
 * @param {string} origin
 * @param {number} timeoutMs
 * @param {typeof fetch} fetchImpl
 */
async function waitForServer(origin, timeoutMs, fetchImpl) {
    const deadline = Date.now() + timeoutMs

    while (Date.now() < deadline) {
        try {
            await fetchImpl(new URL(SITEMAP_PATHS[0], origin), { redirect: "manual", signal: AbortSignal.timeout(5_000) })
            return true
        } catch {
            await sleep(READY_POLL_INTERVAL_MS)
        }
    }

    return false
}

/**
 * Requests every URL from the sitemaps once and returns a summary. Never throws.
 * @param {{ origin: string, concurrency?: number, startupTimeoutMs?: number, fetchImpl?: typeof fetch, log?: (message: string) => void }} options
 */
export async function warmCache({ origin, concurrency = 4, startupTimeoutMs = 120_000, fetchImpl = fetch, log = console.log }) {
    const startedAt = Date.now()
    const summary = { total: 0, ok: 0, failed: 0 }

    if (!(await waitForServer(origin, startupTimeoutMs, fetchImpl))) {
        log(`[cache-warmup] server at ${origin} did not respond within ${Math.round(startupTimeoutMs / 1000)}s, skipping`)
        return summary
    }

    /** @type {string[]} */
    const locations = []
    for (const path of SITEMAP_PATHS) {
        try {
            const response = await fetchImpl(new URL(path, origin), { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
            if (!response.ok) {
                log(`[cache-warmup] ${path} returned ${response.status}, skipping it`)
                continue
            }
            locations.push(...extractSitemapLocations(await response.text()))
        } catch (error) {
            log(`[cache-warmup] could not load ${path}: ${describeError(error)}`)
        }
    }

    const urls = toLocalUrls(locations, origin)
    summary.total = urls.length
    if (urls.length === 0) {
        log("[cache-warmup] no URLs found in the sitemaps")
        return summary
    }

    log(`[cache-warmup] warming ${urls.length} URLs with ${concurrency} parallel requests`)

    let next = 0
    async function worker() {
        while (next < urls.length) {
            const url = urls[next++]
            try {
                // Redirects (e.g. the locale redirect on "/") count as warm: the target is in the list itself.
                const response = await fetchImpl(url, { redirect: "manual", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
                // Read the body so the render completes and the result is written to the cache.
                await response.arrayBuffer()
                if (response.status < 400) {
                    summary.ok++
                } else {
                    summary.failed++
                    log(`[cache-warmup] ${new URL(url).pathname} returned ${response.status}`)
                }
            } catch (error) {
                summary.failed++
                log(`[cache-warmup] ${new URL(url).pathname} failed: ${describeError(error)}`)
            }
        }
    }

    await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, worker))

    const seconds = ((Date.now() - startedAt) / 1000).toFixed(1)
    log(`[cache-warmup] done in ${seconds}s: ${summary.ok} ok, ${summary.failed} failed of ${summary.total}`)
    return summary
}

async function main() {
    if (process.env.CACHE_WARMUP_DISABLED === "true") {
        console.log("[cache-warmup] disabled via CACHE_WARMUP_DISABLED")
        return
    }

    try {
        await warmCache({
            origin: resolveWarmupOrigin(process.env),
            concurrency: positiveInt(process.env.CACHE_WARMUP_CONCURRENCY, 4),
            startupTimeoutMs: positiveInt(process.env.CACHE_WARMUP_STARTUP_TIMEOUT, 120) * 1000,
        })
    } catch (error) {
        console.log(`[cache-warmup] aborted: ${describeError(error)}`)
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    await main()
}
