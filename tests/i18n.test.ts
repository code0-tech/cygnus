import assert from "node:assert/strict"
import test from "node:test"
import { detectLocale, getLocaleFromPath, getPathLocale, isSupportedLocale, localeFromCountry, localizeHref, matchAcceptLanguage, switchLocalePath } from "@/lib/i18n"

test("detects supported locales", () => {
    assert.equal(isSupportedLocale("en"), true)
    assert.equal(isSupportedLocale("de"), true)
    assert.equal(isSupportedLocale("fr"), false)
})

test("gets locale from path with fallback", () => {
    assert.equal(getLocaleFromPath("/de/features"), "de")
    assert.equal(getLocaleFromPath("/en"), "en")
    assert.equal(getLocaleFromPath("/features"), "en")
    assert.equal(getLocaleFromPath("/"), "en")
})

test("localizes internal hrefs only once", () => {
    assert.equal(localizeHref("/features", "de"), "/de/features")
    assert.equal(localizeHref("/", "de"), "/de")
    assert.equal(localizeHref("/en/features", "de"), "/en/features")
    assert.equal(localizeHref("https://example.com", "de"), "https://example.com")
    assert.equal(localizeHref("/features?tab=1#top", "de"), "/de/features?tab=1#top")
})

test("leaves routes outside the localized app and other origins untouched", () => {
    assert.equal(localizeHref("/api/crater/licenses/access?customerId=1", "de"), "/api/crater/licenses/access?customerId=1")
    assert.equal(localizeHref("/api?x=1", "de"), "/api?x=1")
    assert.equal(localizeHref("/admin", "de"), "/admin")
    assert.equal(localizeHref("/_next/static/chunk.js", "de"), "/_next/static/chunk.js")
    assert.equal(localizeHref("//cdn.example.com/file", "de"), "//cdn.example.com/file")
    assert.equal(localizeHref("/apis", "de"), "/de/apis")
})

test("matches Accept-Language headers by quality and base language", () => {
    assert.equal(matchAcceptLanguage("de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7"), "de")
    assert.equal(matchAcceptLanguage("en-US,en;q=0.9,de;q=0.8"), "en")
    assert.equal(matchAcceptLanguage("en;q=0.5, de-AT;q=0.8"), "de")
    assert.equal(matchAcceptLanguage("fr-FR,fr;q=0.9,de;q=0.4"), "de")
    assert.equal(matchAcceptLanguage("DE-ch"), "de")
    assert.equal(matchAcceptLanguage("de;q=0, en;q=0.1"), "en")
    assert.equal(matchAcceptLanguage("fr-FR,fr;q=0.9"), null)
    assert.equal(matchAcceptLanguage("*"), null)
    assert.equal(matchAcceptLanguage(""), null)
    assert.equal(matchAcceptLanguage(null), null)
})

test("maps German-speaking countries to German", () => {
    assert.equal(localeFromCountry("DE"), "de")
    assert.equal(localeFromCountry("at"), "de")
    assert.equal(localeFromCountry("CH"), "de")
    assert.equal(localeFromCountry("US"), null)
    assert.equal(localeFromCountry(undefined), null)
})

test("detects locale with cookie, browser language, then country precedence", () => {
    assert.equal(detectLocale({ cookieLocale: "en", acceptLanguage: "de-DE", country: "DE" }), "en")
    assert.equal(detectLocale({ cookieLocale: "xx", acceptLanguage: "de-DE" }), "de")
    assert.equal(detectLocale({ acceptLanguage: "en-GB", country: "DE" }), "en")
    assert.equal(detectLocale({ acceptLanguage: "fr-FR", country: "AT" }), "de")
    assert.equal(detectLocale({ acceptLanguage: "fr-FR", country: "FR" }), "en")
    assert.equal(detectLocale({}), "en")
})

test("reads and switches the locale prefix of a path", () => {
    assert.equal(getPathLocale("/de/pricing"), "de")
    assert.equal(getPathLocale("/en"), "en")
    assert.equal(getPathLocale("/english"), null)
    assert.equal(getPathLocale("/"), null)
    assert.equal(switchLocalePath("/en/pricing", "de"), "/de/pricing")
    assert.equal(switchLocalePath("/de", "en"), "/en")
    assert.equal(switchLocalePath("/de/blog/my-post", "en"), "/en/blog/my-post")
    assert.equal(switchLocalePath("/en/", "de"), "/de/")
    assert.equal(switchLocalePath("/pricing", "de"), "/de/pricing")
    assert.equal(switchLocalePath("/", "de"), "/de")
})
