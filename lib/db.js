import { neon } from "@neondatabase/serverless"
import { put } from "@vercel/blob"

// Single shared SQL client. The Neon serverless driver uses HTTP, so each
// tagged-template call is a single round trip — we keep the query count low
// to preserve usage credits.
export const sql = neon(process.env.DATABASE_URL)

// We only want to run the (idempotent) schema + seed work once per runtime
// instance instead of on every request. This promise is cached at module
// scope so concurrent requests share the same initialization.
let initPromise = null

const DEFAULT_NOTE_CONTENT = `StoreNotes — Welcome Guide
============================

Thanks for trying StoreNotes, the simple place to upload, search, and
download study notes.

How it works
------------
1. Upload your notes (PDF, slides, docs, images and more, up to 50MB).
2. Add a title, course code, tags, a summary and your name.
3. Choose Public to share with everyone, or Private to keep it to yourself.
4. Search any tab instantly by title, tag, course code or description.

This file is the default public note that ships with every fresh install,
so the Global Library is never empty. Happy studying!
`

async function seedDefaultNote() {
  const rows = await sql`SELECT COUNT(*)::int AS count FROM notes`
  if (rows[0].count > 0) return

  // Upload a real file to Blob so the default note's Download button works.
  const blob = await put("seed/storenotes-welcome-guide.txt", DEFAULT_NOTE_CONTENT, {
    access: "public",
    contentType: "text/plain",
    addRandomSuffix: true,
  })

  await sql`
    INSERT INTO notes
      (title, course_code, tags, description, author, visibility,
       file_url, file_name, file_size, page_count, owner_id)
    VALUES
      ('StoreNotes Welcome Guide', 'INTRO-101',
       ${["welcome", "getting-started", "guide"]},
       'A short welcome guide explaining how to upload, search and download study notes on StoreNotes. Replace it with your own notes whenever you like!',
       'StoreNotes Team', 'public',
       ${blob.url}, 'storenotes-welcome-guide.txt', ${DEFAULT_NOTE_CONTENT.length}, 1, 'system')
  `
}

async function runInit() {
  await sql`
    CREATE TABLE IF NOT EXISTS notes (
      id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      title        text NOT NULL,
      course_code  text,
      tags         text[] NOT NULL DEFAULT '{}',
      description  text,
      author       text,
      visibility   text NOT NULL DEFAULT 'public',
      file_url     text NOT NULL,
      file_name    text,
      file_size    bigint NOT NULL DEFAULT 0,
      page_count   integer,
      owner_id     text NOT NULL,
      created_at   timestamptz NOT NULL DEFAULT now()
    )
  `
  // Index that backs both tab queries (public library + per-user uploads).
  await sql`CREATE INDEX IF NOT EXISTS notes_owner_visibility_idx ON notes (owner_id, visibility, created_at DESC)`

  await seedDefaultNote()
}

export function ensureSchema() {
  if (!initPromise) {
    initPromise = runInit().catch((err) => {
      // Reset so a later request can retry if initialization failed.
      initPromise = null
      throw err
    })
  }
  return initPromise
}
