import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import test from "node:test"
import { createElement, type ComponentType } from "react"

// Bare library entry points resolved while recording; used to prove icons load without their whole library.
const resolvedLibraryEntries = new Set<string>()
let recordLibraryEntries = false
const LIBRARY_ENTRIES = new Set(["@tabler/icons-react", "@icons-pack/react-simple-icons", "@thesvg/react", "@code0-tech/pictor"])

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (recordLibraryEntries && LIBRARY_ENTRIES.has(specifier)) resolvedLibraryEntries.add(specifier)
        return nextResolve(specifier === "server-only" ? "next/dist/compiled/server-only/empty.js" : specifier, context)
    },
    load(url, context, nextLoad) {
        // Pictor's `Icon` (used below as the reference implementation) imports a stylesheet.
        if (url.endsWith(".css")) return { format: "module", shortCircuit: true, source: "" }
        return nextLoad(url, context)
    },
})

const { DEFAULT_ICON_VALUE, normalizeIconValue, parseIconValue } = await import("@/lib/icons/iconValue")
const { loadIcon } = await import("@/lib/icons/loadIcon")
const { renderIconToSvgMarkup } = await import("@/lib/icons/svgMarkup")
const { getActionIconSvg, resolveActionIconTarget } = await import("@/lib/icons/actionIcons")
const { indexSearchIcon, searchIndexedIcons, tokenizeSearchValue } = await import("@/lib/icons/iconSearch")

test("parses stored icon picker values", () => {
    assert.deepEqual(parseIconValue("tabler:IconCube"), { library: "tabler", name: "IconCube" })
    assert.deepEqual(parseIconValue("si:SiGithub"), { library: "si", name: "SiGithub" })
    assert.deepEqual(parseIconValue("tabler:Icon123"), { library: "tabler", name: "Icon123" })
})

test("rejects icon values that are malformed or could escape the icon directories", () => {
    for (const value of ["", "IconCube", ":IconCube", "tabler:", "lucide:IconCube", "tabler:Cube", "si:IconCube", "tabler:Icon/../IconCube", "tabler:../../package", "si:SiGithub.mjs"]) {
        assert.equal(parseIconValue(value), null, value)
    }
})

test("normalizes empty icon values to the default icon", () => {
    assert.equal(normalizeIconValue(undefined), DEFAULT_ICON_VALUE)
    assert.equal(normalizeIconValue("   "), DEFAULT_ICON_VALUE)
    assert.equal(normalizeIconValue(" si:SiGithub "), "si:SiGithub")
})

test("loads single icons, including Tabler aliases without their own module", async () => {
    const TablerIcons = await import("@tabler/icons-react")
    const SimpleIcons = await import("@icons-pack/react-simple-icons")

    // Node resolves the CommonJS entry for the barrels, so compare what the components render rather than identity.
    const markup = async (value: string) => {
        const icon = await loadIcon(value)
        assert.ok(icon, value)
        return renderIconToSvgMarkup(createElement(icon))
    }

    assert.equal(await markup("tabler:IconCube"), renderIconToSvgMarkup(createElement(TablerIcons.IconCube)))
    assert.equal(await markup("tabler:IconBoxSeam"), renderIconToSvgMarkup(createElement(TablerIcons.IconBoxSeam)))
    assert.equal(await markup("si:SiGithub"), renderIconToSvgMarkup(createElement(SimpleIcons.SiGithub)))
})

test("returns null for unknown or invalid icon values", async () => {
    assert.equal(await loadIcon("tabler:IconDoesNotExist"), null)
    assert.equal(await loadIcon("si:SiGithubHex"), null)
    assert.equal(await loadIcon("tabler:../../package"), null)
})

test("serializes icon elements to escaped SVG markup", () => {
    function Glyph(props: { label: string }) {
        return createElement("svg", { viewBox: "0 0 24 24", strokeWidth: 2, className: "glyph", style: { fillOpacity: 0.5 } }, createElement("title", null, props.label), createElement("path", { d: 'M0 0"/><script>' }))
    }

    assert.equal(
        renderIconToSvgMarkup(createElement(Glyph, { label: "a < b & c" })),
        '<svg viewBox="0 0 24 24" stroke-width="2" class="glyph" style="fill-opacity:0.5"><title>a &lt; b &amp; c</title><path d="M0 0&quot;/&gt;&lt;script&gt;"></path></svg>',
    )
})

test("maps action icon values with Pictor's naming rules", () => {
    assert.deepEqual(resolveActionIconTarget("tabler:arrow-right"), { library: "tabler", name: "IconArrowRight" })
    assert.deepEqual(resolveActionIconTarget("IconBolt"), { library: "tabler", name: "IconBolt" })
    assert.deepEqual(resolveActionIconTarget("simple:Github"), { library: "simple", name: "SiGithub" })
    assert.deepEqual(resolveActionIconTarget("codezero:GLS"), { library: "codezero", name: "gls" })
    assert.deepEqual(resolveActionIconTarget("thesvg:1040-com-badge"), { library: "thesvg", name: "I1040ComBadge", slug: "1040-com-badge" })
    assert.deepEqual(resolveActionIconTarget("thesvg:github/dark"), { library: "thesvg", name: "Github", slug: "github", variant: "dark" })
})

test("loads action icons from single icon modules instead of library entry points", async () => {
    recordLibraryEntries = true
    try {
        for (const value of ["tabler:rocket", "simple:Discord", "codezero:gls", "thesvg:gitlab", "thesvg:slack/mono"]) {
            assert.match((await getActionIconSvg(value)) ?? "", /^<svg[\s>]/, value)
        }
    } finally {
        recordLibraryEntries = false
    }

    assert.deepEqual([...resolvedLibraryEntries], [])
})

test("returns no markup for actions without an icon", async () => {
    assert.equal(await getActionIconSvg(undefined), undefined)
    assert.equal(await getActionIconSvg(""), undefined)
})

test("renders action icons exactly like Pictor's Icon, without loading whole libraries", async () => {
    const { resolveIcon } = (await import("@code0-tech/pictor/dist/components/icon/Icon.js")) as { resolveIcon: (value: string) => ComponentType<Record<string, unknown>> }
    // Pictor passes `size` explicitly; server markup leaves sizing to CSS, so the size attributes are not compared.
    const withoutSize = (markup: string) => markup.replace(/ (width|height)="24"/g, "")
    const values = [
        "tabler:note",
        "tabler:bolt",
        "tabler:box-seam",
        "arrow_right",
        "tabler:does-not-exist",
        "simple:github",
        "simple:Github",
        "simple:GithubHex",
        "codezero:gls",
        "codezero:CodeZero",
        "codezero:unknown",
        "thesvg:github",
        "thesvg:github/dark",
        "thesvg:1040-com-badge",
        "thesvg:1040ComBadge",
        "thesvg:does-not-exist",
        "unknown:value",
    ]

    for (const value of values) {
        const pictorIcon = resolveIcon(value)
        // Pictor would crash rendering Simple Icons' `*Hex` string exports; the server falls back to its default icon.
        const expected = value === "simple:GithubHex" ? resolveIcon("tabler:note") : pictorIcon
        assert.equal(withoutSize((await getActionIconSvg(value)) ?? ""), withoutSize(renderIconToSvgMarkup(createElement(expected, {}))), value)
    }
})

test("ranks icon search results like the previous picker", () => {
    const icons = [
        { label: "tabler:BrandGithubCopilot", name: "IconBrandGithubCopilot", value: "tabler:IconBrandGithubCopilot" },
        { label: "si:SiGithub", name: "SiGithub", value: "si:SiGithub" },
        { label: "tabler:Cube", name: "IconCube", value: "tabler:IconCube" },
        { label: "tabler:BrandGithub", name: "IconBrandGithub", value: "tabler:IconBrandGithub" },
    ].map(indexSearchIcon)

    assert.deepEqual(tokenizeSearchValue("si:SiGithubActions"), ["si", "si", "github", "actions"])
    assert.deepEqual(
        searchIndexedIcons(icons, "github").map(({ value }) => value),
        // Equal scores keep catalog order, exactly as the plugin's client-side search did.
        ["tabler:IconBrandGithubCopilot", "si:SiGithub", "tabler:IconBrandGithub"],
    )
    assert.deepEqual(searchIndexedIcons(icons, "brand git").map(({ value }) => value), ["tabler:IconBrandGithubCopilot", "tabler:IconBrandGithub"])
    assert.deepEqual(searchIndexedIcons(icons, "github cube"), [], "every query token has to match")
    assert.equal(searchIndexedIcons(icons, "  ").length, icons.length, "an empty query lists everything in catalog order")
})

test("icon picker endpoints require a signed-in user and validate their parameters", async () => {
    const { iconPickerEndpoints } = await import("@/lib/icons/iconPickerEndpoints")
    const [search, icon] = iconPickerEndpoints
    const request = (user: unknown, params: Record<string, string>) => ({ searchParams: new URLSearchParams(params), user }) as unknown as Parameters<typeof search.handler>[0]

    assert.equal((await search.handler(request(null, { q: "cube" }))).status, 401)
    assert.equal((await icon.handler(request(null, { value: DEFAULT_ICON_VALUE }))).status, 401)

    const user = { id: 1 }
    assert.equal((await search.handler(request(user, { library: "lucide" }))).status, 400)
    assert.equal((await search.handler(request(user, { page: "0" }))).status, 400)
    assert.equal((await search.handler(request(user, { q: "x".repeat(101) }))).status, 400)
    assert.equal((await icon.handler(request(user, {}))).status, 400)
    assert.equal((await icon.handler(request(user, { value: "tabler:IconDoesNotExist" }))).status, 404)

    const lookup = await icon.handler(request(user, { value: "tabler:IconBoxSeam" }))
    assert.equal(lookup.status, 200)
    assert.match(lookup.headers.get("Cache-Control") ?? "", /^private/)
    const option = (await lookup.json()) as { label: string; svg: string; value: string }
    assert.equal(option.label, "tabler:Package", "Tabler aliases keep the label of their canonical icon")
    assert.match(option.svg, /^<svg[\s>]/)
})

test("icon picker search pages through the catalog on the server", async () => {
    const { ICON_PICKER_PAGE_SIZE, getIconPickerOption, searchIconPicker } = await import("@/lib/icons/iconCatalog")

    const firstPage = await searchIconPicker({ library: null, page: 1, query: "" })
    assert.equal(firstPage.icons.length, ICON_PICKER_PAGE_SIZE)
    assert.ok(firstPage.hasNextPage)
    assert.ok(firstPage.totalDocs > 9000, "lists every Tabler and Simple Icons icon")
    assert.ok(firstPage.icons.every((option) => parseIconValue(option.value) && option.svg.startsWith("<svg")))

    const github = await searchIconPicker({ library: "si", page: 1, query: "github" })
    assert.equal(github.icons[0]?.value, "si:SiGithub")
    assert.ok(github.icons.every((option) => option.value.startsWith("si:")))

    const lastPage = await searchIconPicker({ library: null, page: Math.ceil(firstPage.totalDocs / ICON_PICKER_PAGE_SIZE), query: "" })
    assert.equal(lastPage.hasNextPage, false)

    assert.deepEqual(await getIconPickerOption(DEFAULT_ICON_VALUE).then((icon) => icon?.label), "tabler:Cube")
    assert.equal(await getIconPickerOption("si:SiGithubHex"), null)
})
