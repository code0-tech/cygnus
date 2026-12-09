import { guestCheckoutId, readGuestCheckoutSession, guestCheckoutRequestAllowed, clearGuestCheckoutSession } from "@/lib/checkout/guestCheckoutSession"
import { CRATER_USER_LOGIN_COOKIE_NAME, CRATER_USER_LOGIN_COOKIE_VALUE } from "@/lib/crater/sessionCookies"
import type { NextResponse } from "next/server"

export type CraterSessionAuthorization =
    | {
          status: "authenticated"
          token: string
      }
    | {
          status: "invalid"
      }
    | {
          status: "missing"
      }

const CRATER_SESSION_AUTHORIZATION_PATTERN = /^Session ([^\s]+)$/
const CRATER_SESSION_TOKEN_PATTERN = /^[^\s]+$/
const CRATER_SESSION_COOKIE_BASE_NAME = "crater_session"
// Browsers only accept a __Secure- cookie when it is set with Secure from an HTTPS origin, so a sibling
// subdomain or a plain-HTTP response cannot plant or overwrite it.
const CRATER_SESSION_SECURE_COOKIE_NAME = `__Secure-${CRATER_SESSION_COOKIE_BASE_NAME}`
const CRATER_SESSION_COOKIE_PATH = "/api/crater"
// The marker is read by pages outside /api/crater, so it needs the whole site as its path.
const CRATER_USER_LOGIN_COOKIE_PATH = "/"

/**
 * Whether Crater cookies carry the Secure attribute. `next build` deployments run through the standalone
 * server, which forces NODE_ENV=production, so staging is covered as long as it is not served by `next dev`.
 * Development stays insecure because Safari drops Secure cookies on http://localhost.
 */
function craterCookieSecure() {
    return process.env.NODE_ENV === "production"
}

function craterSessionCookieName() {
    return craterCookieSecure() ? CRATER_SESSION_SECURE_COOKIE_NAME : CRATER_SESSION_COOKIE_BASE_NAME
}

/**
 * Seconds until the Crater session expires, for the cookie's Max-Age. Crater sets `expiresAt` server-side
 * (seven days by default); without a usable value the cookie stays a browser-session cookie, and Crater
 * still rejects the token once it has expired.
 */
export function craterSessionCookieMaxAge(expiresAt: string | null | undefined, now = Date.now()) {
    if (!expiresAt) return undefined
    const expiresAtMs = Date.parse(expiresAt)
    if (Number.isNaN(expiresAtMs)) return undefined
    return Math.max(0, Math.floor((expiresAtMs - now) / 1000))
}

function readCookie(request: Request, name: string) {
    const cookieHeader = request.headers.get("cookie")
    if (!cookieHeader) return null

    for (const cookie of cookieHeader.split(";")) {
        const separatorIndex = cookie.indexOf("=")
        if (separatorIndex < 0 || cookie.slice(0, separatorIndex).trim() !== name) continue
        try {
            return decodeURIComponent(cookie.slice(separatorIndex + 1).trim())
        } catch {
            return ""
        }
    }

    return null
}

export function readCraterSessionAuthorization(request: Request, authorizationHeaderOnly = false): CraterSessionAuthorization {
    const authorization = request.headers.get("authorization")

    if (authorizationHeaderOnly) {
        if (!authorization) return { status: "missing" }
        const match = CRATER_SESSION_AUTHORIZATION_PATTERN.exec(authorization)
        return match ? { status: "authenticated", token: match[1] } : { status: "invalid" }
    }

    if (guestCheckoutId(request) !== null) {
        const guest = readGuestCheckoutSession(request)
        return guest && guestCheckoutRequestAllowed(request, guest) ? { status: "authenticated", token: guest.token } : { status: "invalid" }
    }

    const cookieToken = readCookie(request, craterSessionCookieName())
    if (cookieToken !== null) {
        return CRATER_SESSION_TOKEN_PATTERN.test(cookieToken) ? { status: "authenticated", token: cookieToken } : { status: "invalid" }
    }

    if (!authorization) {
        return { status: "missing" }
    }

    const match = CRATER_SESSION_AUTHORIZATION_PATTERN.exec(authorization)

    if (!match) {
        return { status: "invalid" }
    }

    return {
        status: "authenticated",
        token: match[1],
    }
}

/** Whether the request already carries the account session cookie (as opposed to an Authorization header). */
export function hasCraterSessionCookie(request: Request) {
    return readCookie(request, craterSessionCookieName()) !== null
}

// The secure deployment used to write an unprefixed cookie. It is never read there any more, because
// accepting it would let a planted unprefixed cookie bypass the __Secure- guarantee; it is only expired.
function expireLegacyCraterSessionCookie(response: NextResponse) {
    if (!craterCookieSecure()) return
    response.cookies.set(CRATER_SESSION_COOKIE_BASE_NAME, "", {
        httpOnly: true,
        maxAge: 0,
        path: CRATER_SESSION_COOKIE_PATH,
        sameSite: "lax",
        secure: true,
    })
}

/**
 * Stores the Crater session token. Pass the `expiresAt` Crater returned with the session so the cookie
 * expires together with it instead of outliving it for as long as the browser keeps its session.
 */
export function setCraterSessionCookie(response: NextResponse, token: string, expiresAt?: string | null) {
    const maxAge = craterSessionCookieMaxAge(expiresAt)
    response.cookies.set(craterSessionCookieName(), token, {
        httpOnly: true,
        ...(maxAge === undefined ? {} : { maxAge }),
        path: CRATER_SESSION_COOKIE_PATH,
        sameSite: "lax",
        secure: craterCookieSecure(),
    })
    expireLegacyCraterSessionCookie(response)
    return response
}

// Readable by the browser on purpose: it carries no token, and the checkout has to be able to notice a
// marked session that Crater no longer accepts. It shares the session's lifetime so the two expire together.
export function setCraterUserLoginCookie(response: NextResponse, expiresAt?: string | null) {
    const maxAge = craterSessionCookieMaxAge(expiresAt)
    response.cookies.set(CRATER_USER_LOGIN_COOKIE_NAME, CRATER_USER_LOGIN_COOKIE_VALUE, {
        httpOnly: false,
        ...(maxAge === undefined ? {} : { maxAge }),
        path: CRATER_USER_LOGIN_COOKIE_PATH,
        sameSite: "lax",
        secure: craterCookieSecure(),
    })
    return response
}

export function clearCraterSessionCookie(response: NextResponse, request?: Request) {
    if (request && guestCheckoutId(request) !== null) return clearGuestCheckoutSession(response, request)
    response.cookies.set(craterSessionCookieName(), "", {
        httpOnly: true,
        maxAge: 0,
        path: CRATER_SESSION_COOKIE_PATH,
        sameSite: "lax",
        secure: craterCookieSecure(),
    })
    expireLegacyCraterSessionCookie(response)
    // Clear the account marker together with the account session.
    response.cookies.set(CRATER_USER_LOGIN_COOKIE_NAME, "", {
        httpOnly: false,
        maxAge: 0,
        path: CRATER_USER_LOGIN_COOKIE_PATH,
        sameSite: "lax",
        secure: craterCookieSecure(),
    })
    return response
}
