import { cookies } from "next/headers"

const COOKIE_NAME = "sn_uid"

// Reads the anonymous session id set by middleware. Falls back to "anonymous"
// in the rare case the cookie is missing (e.g. first request race).
export async function getUserId() {
  const store = await cookies()
  return store.get(COOKIE_NAME)?.value || "anonymous"
}
