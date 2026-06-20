"use client"

import { Download, FileText, Lock, Globe, Hash } from "lucide-react"
import { formatBytes, formatDate } from "@/lib/format"

export function NoteCard({ note }) {
  const isPrivate = note.visibility === "private"
  const fileName = note.file_name || "study-note"

  return (
    <article className="group flex flex-col rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <FileText className="size-5" aria-hidden="true" />
        </div>
        <span
          className={
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium " +
            (isPrivate ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary")
          }
        >
          {isPrivate ? <Lock className="size-3" aria-hidden="true" /> : <Globe className="size-3" aria-hidden="true" />}
          {isPrivate ? "Private" : "Public"}
        </span>
      </div>

      <div className="mt-4 flex-1">
        <h3 className="text-pretty text-base font-semibold leading-snug text-card-foreground">{note.title}</h3>

        {note.course_code ? (
          <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
            <Hash className="size-3" aria-hidden="true" />
            {note.course_code}
          </div>
        ) : null}

        {note.description ? (
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{note.description}</p>
        ) : null}

        {note.tags && note.tags.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {note.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground"
              >
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <dl className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {note.author ? (
          <div>
            <dt className="sr-only">Author</dt>
            <dd>by {note.author}</dd>
          </div>
        ) : null}
        {note.page_count ? (
          <div>
            <dt className="sr-only">Pages</dt>
            <dd>{note.page_count} pages</dd>
          </div>
        ) : null}
        <div>
          <dt className="sr-only">File size</dt>
          <dd>{formatBytes(note.file_size)}</dd>
        </div>
        <div>
          <dt className="sr-only">Uploaded</dt>
          <dd>{formatDate(note.created_at)}</dd>
        </div>
      </dl>

      <a
        href={note.file_url}
        download={fileName}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Download className="size-4" aria-hidden="true" />
        Download
      </a>
    </article>
  )
}
