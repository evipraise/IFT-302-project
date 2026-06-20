import { NextResponse } from "next/server"
import { sql, ensureSchema } from "@/lib/db"
import { getUserId } from "@/lib/session"

// GET /api/notes?tab=global|mine
// - global: every public note across the platform (incl. the seeded default)
// - mine:   every note owned by the current session user (public + private)
export async function GET(request) {
  try {
    await ensureSchema()
    const userId = await getUserId()
    const tab = request.nextUrl.searchParams.get("tab") === "mine" ? "mine" : "global"

    // One indexed query per request to keep credit usage minimal.
    const notes =
      tab === "mine"
        ? await sql`
            SELECT * FROM notes
            WHERE owner_id = ${userId}
            ORDER BY created_at DESC
          `
        : await sql`
            SELECT * FROM notes
            WHERE visibility = 'public'
            ORDER BY created_at DESC
          `

    return NextResponse.json({ notes, userId })
  } catch (error) {
    console.error("[v0] GET /api/notes failed:", error)
    return NextResponse.json({ error: "Failed to load notes" }, { status: 500 })
  }
}

// POST /api/notes — saves metadata after a file has been uploaded to Blob.
export async function POST(request) {
  try {
    await ensureSchema()
    const userId = await getUserId()
    const body = await request.json()

    const title = (body.title || "").trim()
    const fileUrl = (body.fileUrl || "").trim()
    if (!title || !fileUrl) {
      return NextResponse.json({ error: "Title and uploaded file are required" }, { status: 400 })
    }

    const tags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean)
      : String(body.tags || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)

    const visibility = body.visibility === "private" ? "private" : "public"
    const pageCount = Number.isFinite(Number(body.pageCount)) && Number(body.pageCount) > 0 ? Number(body.pageCount) : null

    const rows = await sql`
      INSERT INTO notes
        (title, course_code, tags, description, author, visibility,
         file_url, file_name, file_size, page_count, owner_id)
      VALUES
        (${title}, ${(body.courseCode || "").trim() || null}, ${tags},
         ${(body.description || "").trim() || null}, ${(body.author || "").trim() || null},
         ${visibility}, ${fileUrl}, ${(body.fileName || "").trim() || null},
         ${Number(body.fileSize) || 0}, ${pageCount}, ${userId})
      RETURNING *
    `

    return NextResponse.json({ note: rows[0] })
  } catch (error) {
    console.error("[v0] POST /api/notes failed:", error)
    return NextResponse.json({ error: "Failed to save note" }, { status: 500 })
  }
}
