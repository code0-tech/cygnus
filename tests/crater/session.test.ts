import assert from "node:assert/strict"
import test from "node:test"
import { NextResponse } from "next/server"
import {
    clearCraterSessionCookie,
    craterSessionCookieMaxAge,
    hasCraterSessionCookie,
    readCraterSessionAuthorization,
    setCraterSessionCookie,
    setCraterUserLoginCookie,
} from "@/lib/crater/session.server"

function withNodeEnv<T>(value: string | undefined, run: () => T): T {
    const env = process.env as Record<string, string | undefined>
    const previous = env.NODE_ENV
    if (value === undefined) delete env.NODE_ENV
    else env.NODE_ENV = value
    try {
        return run()
    } finally {
        if (previous === undefined) delete env.NODE_ENV
        else env.NODE_ENV = previous
    }
}

test("derives the cookie Max-Age from the Crater session expiresAt", () => {
    const now = Date.parse("2026-12-09T10:00:00Z")
    assert.equal(craterSessionCookieMaxAge("2026-12-16T10:00:00Z", now), 7 * 24 * 60 * 60)
    assert.equal(craterSessionCookieMaxAge("2026-12-09T10:00:01.900Z", now), 1)
    assert.equal(craterSessionCookieMaxAge("2026-12-09T09:00:00Z", now), 0)
    assert.equal(craterSessionCookieMaxAge(null, now), undefined)
    assert.equal(craterSessionCookieMaxAge("not-a-time", now), undefined)
})

test("expires the session and login marker cookies together with the Crater session", () => {
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    const cookies = setCraterUserLoginCookie(setCraterSessionCookie(NextResponse.json({}), "c_ust_example", expiresAt), expiresAt).headers.getSetCookie()
    const session = cookies.find((cookie) => cookie.startsWith("crater_session=")) ?? ""
    const marker = cookies.find((cookie) => cookie.startsWith("crater_user_login=")) ?? ""

    for (const cookie of [session, marker]) {
        const maxAge = Number(/Max-Age=(\d+)/i.exec(cookie)?.[1])
        assert.ok(maxAge > 7 * 24 * 60 * 60 - 5 && maxAge <= 7 * 24 * 60 * 60, cookie)
    }
    assert.match(session, /HttpOnly/i)
    assert.match(session, /Path=\/api\/crater/i)
})

test("keeps a browser-session cookie when Crater returned no expiry", () => {
    const cookie = setCraterSessionCookie(NextResponse.json({}), "c_ust_example").headers.get("set-cookie") ?? ""
    assert.match(cookie, /^crater_session=c_ust_example/)
    assert.doesNotMatch(cookie, /Max-Age|Expires/i)
})

test("uses a Secure __Secure- prefixed session cookie in production and expires the legacy name", () => {
    withNodeEnv("production", () => {
        const expiresAt = new Date(Date.now() + 60_000).toISOString()
        const cookies = setCraterSessionCookie(NextResponse.json({}), "c_ust_example", expiresAt).headers.getSetCookie()
        const session = cookies.find((cookie) => cookie.startsWith("__Secure-crater_session=")) ?? ""

        assert.match(session, /^__Secure-crater_session=c_ust_example/)
        assert.match(session, /Secure/)
        assert.match(session, /HttpOnly/i)
        assert.ok(cookies.some((cookie) => /^crater_session=;/.test(cookie) && /Max-Age=0/i.test(cookie)))

        const cleared = clearCraterSessionCookie(NextResponse.json({})).headers.getSetCookie()
        assert.ok(cleared.some((cookie) => /^__Secure-crater_session=;/.test(cookie) && /Max-Age=0/i.test(cookie) && /Secure/.test(cookie)))
        assert.ok(cleared.some((cookie) => /^crater_session=;/.test(cookie) && /Max-Age=0/i.test(cookie)))
    })
})

test("only accepts the prefixed session cookie in production", () => {
    withNodeEnv("production", () => {
        const prefixed = new Request("https://example.com", { headers: { cookie: "__Secure-crater_session=secure-token" } })
        const legacy = new Request("https://example.com", { headers: { cookie: "crater_session=planted-token" } })

        assert.deepEqual(readCraterSessionAuthorization(prefixed), { status: "authenticated", token: "secure-token" })
        assert.deepEqual(readCraterSessionAuthorization(legacy), { status: "missing" })
        assert.equal(hasCraterSessionCookie(prefixed), true)
        assert.equal(hasCraterSessionCookie(legacy), false)
    })
})

test("reads a Crater session token from the Session authorization scheme", () => {
    const request = new Request("https://example.com", {
        headers: {
            authorization: "Session c_ust_example",
        },
    })

    assert.deepEqual(readCraterSessionAuthorization(request), {
        status: "authenticated",
        token: "c_ust_example",
    })
})

test("prefers the HttpOnly Crater session cookie", () => {
    const request = new Request("https://example.com", {
        headers: {
            authorization: "Session header-token",
            cookie: "other=value; crater_session=cookie-token",
        },
    })

    assert.deepEqual(readCraterSessionAuthorization(request), {
        status: "authenticated",
        token: "cookie-token",
    })
})

test("reports a missing authorization header", () => {
    const request = new Request("https://example.com")

    assert.deepEqual(readCraterSessionAuthorization(request), {
        status: "missing",
    })
})

test("rejects Bearer and malformed authorization headers", () => {
    const bearerRequest = new Request("https://example.com", {
        headers: {
            authorization: "Bearer c_ust_example",
        },
    })
    const malformedRequest = new Request("https://example.com", {
        headers: {
            authorization: "Session token with spaces",
        },
    })

    assert.deepEqual(readCraterSessionAuthorization(bearerRequest), {
        status: "invalid",
    })
    assert.deepEqual(readCraterSessionAuthorization(malformedRequest), {
        status: "invalid",
    })
})

test("can require the URL-provided authorization header instead of the session cookie", () => {
    const request = new Request("https://example.com", {
        headers: {
            authorization: "Session url-session-token",
            cookie: "crater_session=cookie-token",
        },
    })

    assert.deepEqual(readCraterSessionAuthorization(request, true), {
        status: "authenticated",
        token: "url-session-token",
    })
    assert.deepEqual(readCraterSessionAuthorization(new Request("https://example.com", { headers: { cookie: "crater_session=cookie-token" } }), true), {
        status: "missing",
    })
})
