import { BLOG_PAGE_SIZE, getBlogPosts } from "@/lib/cms"
import { isSupportedLocale } from "@/lib/i18n"
import { NextRequest, NextResponse } from "next/server"

const CATEGORY_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,99}$/i

export async function GET(request: NextRequest) {
    const { searchParams } = request.nextUrl
    const locale = searchParams.get("locale")
    const page = Number(searchParams.get("page") ?? "1")
    const limit = Number(searchParams.get("limit") ?? BLOG_PAGE_SIZE)
    const category = searchParams.get("category")

    if (!locale || !isSupportedLocale(locale)) {
        return NextResponse.json({ error: "Invalid locale." }, { status: 400 })
    }

    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
        return NextResponse.json({ error: "Invalid pagination parameters." }, { status: 400 })
    }

    if (category !== null && !CATEGORY_SLUG_PATTERN.test(category)) {
        return NextResponse.json({ error: "Invalid category." }, { status: 400 })
    }

    const result = await getBlogPosts(locale, { page, limit, category })

    return NextResponse.json(result)
}
