"use client"
import { createPortableAdmin, type PreviewRoute } from "@code0-tech/cygnus-cms/portable"

const route: PreviewRoute = (row, lang) => {
    const d = row[lang],
        slug = encodeURIComponent(d.customSlug || d.slug || "")
    const base = "/" + lang
    if (row.kind === "pages") return base + (slug === "main" ? "" : slug === "blog-details" ? "/blog" : slug === "action-details" ? "/actions" : "/" + slug)
    if (["jobs", "blog", "actions"].includes(row.kind)) return base + "/" + row.kind + "/" + slug
    if (row.kind === "team-members") return base + "/about-us"
    if (row.kind === "blog-categories") return base + "/blog"
    return base
}

export default createPortableAdmin(route)
