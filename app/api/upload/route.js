import { handleUpload } from "@vercel/blob/client"
import { NextResponse } from "next/server"

const MAX_BYTES = 50 * 1024 * 1024 // 50MB

// Client-side upload flow. The browser sends the file directly to Blob, which
// safely supports large files (50+ pages, up to 50MB) and bypasses the ~4.5MB
// serverless body limit. This route only mints short-lived upload tokens.
export async function POST(request) {
  const body = await request.json()

  try {
    const jsonResponse = await handleUpload({
      request,
      body,
      onBeforeGenerateToken: async () => ({
        access: "public",
        maximumSizeInBytes: MAX_BYTES,
        addRandomSuffix: true,
        allowedContentTypes: [
          "application/pdf",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "application/vnd.ms-powerpoint",
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          "text/plain",
          "text/markdown",
          "image/png",
          "image/jpeg",
          "image/webp",
          "application/zip",
        ],
      }),
      onUploadCompleted: async () => {
        // Metadata is persisted separately via POST /api/notes once the client
        // receives the final blob URL, so nothing to do here.
      },
    })

    return NextResponse.json(jsonResponse)
  } catch (error) {
    console.error("[v0] upload token error:", error)
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
