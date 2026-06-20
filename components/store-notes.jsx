"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { Search, Plus, Library, FolderClosed, FileQuestion } from "lucide-react"
import { NoteCard } from "@/components/note-card"
import { UploadForm } from "@/components/upload-form"

const fetcher = (url) => fetch(url).then((r) => r.json())

const TABS = [
  { key: "global", label: "Global Library", icon: Library },
  { key: "mine", label: "My Uploads", icon: FolderClosed },
]

export function StoreNotes() {
  const [tab, setTab] = useState("global")
  const [query, setQuery] = useState("")
  const [showUpload, setShowUpload] = useState(false)

  const { data, isLoading, mutate } = useSWR(`/api/notes?tab=${tab}`, fetcher, {
    revalidateOnFocus: false,
  })

  const notes = data?.notes || []

  // Real-time, client-side filtering across the active tab — no extra API calls.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return notes
    return notes.filter((n) => {
      const haystack = [n.title, n.course_code, n.description, ...(n.tags || [])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [notes, query])

  function handleUploaded() {
    setShowUpload(false)
    setQuery("")
    // Refresh the active list to include the new note.
    mutate()
  }

  return (
    <div className="min-h-dvh">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <span className="text-lg font-bold tracking-tight text-foreground">StoreNotes</span>
            <p className="hidden text-sm text-muted-foreground sm:block">
              Upload, search and download study notes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowUpload(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" />
            Upload note
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Hero / intro */}
        <div className="mb-6">
          <h1 className="text-balance text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Your shared library of study notes
          </h1>
          <p className="mt-1 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
            Browse notes shared by everyone, or manage your own uploads. Search instantly by title,
            tag, course code or description.
          </p>
        </div>

        {/* Search */}
        <div className="relative mb-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, tag, course code or description…"
            className="h-12 w-full rounded-xl border border-border bg-card pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            aria-label="Search notes"
          />
        </div>

        {/* Tabs */}
        <div className="mb-6 flex items-center gap-1 rounded-xl border border-border bg-card p-1">
          {TABS.map((t) => {
            const Icon = t.icon
            const active = tab === t.key
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={
                  "inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors " +
                  (active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground")
                }
                aria-pressed={active}
              >
                <Icon className="size-4" />
                {t.label}
              </button>
            )
          })}
        </div>

        {/* Content */}
        {isLoading ? (
          <SkeletonGrid />
        ) : filtered.length === 0 ? (
          <EmptyState query={query} tab={tab} onUpload={() => setShowUpload(true)} />
        ) : (
          <>
            <p className="mb-3 text-xs text-muted-foreground">
              {filtered.length} {filtered.length === 1 ? "note" : "notes"}
              {query ? " match your search" : ""}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((note) => (
                <NoteCard key={note.id} note={note} />
              ))}
            </div>
          </>
        )}
      </main>

      {showUpload ? <UploadForm onClose={() => setShowUpload(false)} onUploaded={handleUploaded} /> : null}
    </div>
  )
}

function SkeletonGrid() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-56 animate-pulse rounded-xl border border-border bg-card" />
      ))}
    </div>
  )
}

function EmptyState({ query, tab, onUpload }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        <FileQuestion className="size-6" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-foreground">
        {query
          ? "No matching notes"
          : tab === "mine"
            ? "You haven't uploaded anything yet"
            : "No notes here yet"}
      </h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {query
          ? "Try a different keyword, tag, or course code."
          : "Upload your first study note to get started — it only takes a moment."}
      </p>
      {!query ? (
        <button
          type="button"
          onClick={onUpload}
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Plus className="size-4" />
          Upload note
        </button>
      ) : null}
    </div>
  )
}
