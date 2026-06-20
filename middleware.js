import { NextResponse } from "next/server"

const COOKIE_NAME = "sn_uid"

// Assigns a stable anonymous session id via cookie so we can scope "My Uploads"
// without requiring a full auth system. Runs at the edge and adds no API calls.
export function middleware(request) {
  const existing = request.cookies.get(COOKIE_NAME)?.value
  const response = NextResponse.next()

  if (!existing) {
    const id = crypto.randomUUID()
    response.cookies.set(COOKIE_NAME, id, {
      httpOnly: false, // readable client-side so the UI knows the current user
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    })
  }

  return response
}

export const config = {
  // Run on pages and API routes, skip static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|jpg|jpeg|gif|webp)$).*)"],
}
