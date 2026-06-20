"use client"

import { useRef, useState } from "react"
import { upload } from "@vercel/blob/client"
import { UploadCloud, File as FileIcon, X, Loader2 } from "lucide-react"
import { formatBytes } from "@/lib/format"

const MAX_BYTES = 50 * 1024 * 1024 // 50MB

const EMPTY = {
  title: "",
  courseCode: "",
  tags: "",
  description: "",
  author: "",
  pageCount: "",
  visibility: "public",
}

export function UploadForm({ onClose, onUploaded }) {
  const [meta, setMeta] = useState(EMPTY)
  const [file, setFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState("idle") // idle | uploading | saving | error
  const [error, setError] = useState("")
  const inputRef = useRef(null)

  const update = (key) => (e) => setMeta((m) => ({ ...m, [key]: e.target.value }))

  function pickFile(selected) {
    setError("")
    if (!selected) return
    if (selected.size > MAX_BYTES) {
      setError(`File is too large. Maximum size is ${formatBytes(MAX_BYTES)}.`)
      return
    }
    setFile(selected)
  }

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    pickFile(e.dataTransfer.files?.[0])
  }

  async function onSubmit(e) {
    e.preventDefault()
    setError("")

    if (!file) {
      setError("Please choose a file to upload.")
      return
    }
    if (!meta.title.trim()) {
      setError("Please enter a note title.")
      return
    }

    try {
      // 1. Upload the file straight to Blob from the browser (handles up to 50MB)
      setStatus("uploading")
      setProgress(0)
      const blob = await upload(file.name, file, {
        access: "public",
        handleUploadUrl: "/api/upload",
        onUploadProgress: (e) => setProgress(Math.round(e.percentage)),
      })

      // 2. Persist the metadata pointing at the uploaded file.
      setStatus("saving")
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...meta,
          fileUrl: blob.url,
          fileName: file.name,
          fileSize: file.size,
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || "Failed to save note")
      }

      const { note } = await res.json()
      onUploaded(note)
    } catch (err) {
      console.error("[v0] upload failed:", err)
      setStatus("error")
      setError(err.message || "Something went wrong during upload.")
    }
  }

  const busy = status === "uploading" || status === "saving"

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-foreground/40 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-title"
    >
      <div className="my-auto w-full max-w-2xl rounded-2xl border border-border bg-card shadow-xl">
        <header className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h2 id="upload-title" className="text-lg font-semibold text-card-foreground">
              Upload a study note
            </h2>
            <p className="text-sm text-muted-foreground">Add details so others can find it easily.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
            aria-label="Close upload form"
          >
            <X className="size-5" />
          </button>
        </header>

        <form onSubmit={onSubmit} className="space-y-5 px-6 py-5">
          {/* Drop zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={
              "rounded-xl border-2 border-dashed p-6 text-center transition-colors " +
              (dragging ? "border-primary bg-primary/5" : "border-border bg-secondary/40")
            }
          >
            {file ? (
              <div className="flex items-center justify-between gap-3 rounded-lg bg-card px-3 py-2 text-left">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
                    <FileIcon className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-card-foreground">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                  </div>
                </div>
                {!busy ? (
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label="Remove file"
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </div>
            ) : (
              <>
                <UploadCloud className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-card-foreground">
                  Drag &amp; drop your file here
                </p>
                <p className="text-xs text-muted-foreground">PDF, DOCX, PPTX, TXT, images — up to 50MB</p>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="mt-3 inline-flex h-9 items-center rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Choose file
                </button>
              </>
            )}
            <input
              ref={inputRef}
              type="file"
              className="sr-only"
              onChange={(e) => pickFile(e.target.files?.[0])}
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,.zip"
            />
          </div>

          {/* Progress bar */}
          {busy ? (
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="size-3.5 animate-spin" />
                  {status === "uploading" ? "Uploading…" : "Saving details…"}
                </span>
                <span>{status === "uploading" ? `${progress}%` : ""}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-200"
                  style={{ width: `${status === "saving" ? 100 : progress}%` }}
                />
              </div>
            </div>
          ) : null}

          {/* Metadata grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Note title" required className="sm:col-span-2">
              <input
                value={meta.title}
                onChange={update("title")}
                required
                placeholder="e.g. Calculus II — Integration Techniques"
                className={inputClass}
              />
            </Field>

            <Field label="Course code">
              <input value={meta.courseCode} onChange={update("courseCode")} placeholder="MATH-202" className={inputClass} />
            </Field>

            <Field label="Author name">
              <input value={meta.author} onChange={update("author")} placeholder="Your name" className={inputClass} />
            </Field>

            <Field label="Tags (comma-separated)" className="sm:col-span-2">
              <input
                value={meta.tags}
                onChange={update("tags")}
                placeholder="integrals, exam-prep, semester-1"
                className={inputClass}
              />
            </Field>

            <Field label="Page count">
              <input
                type="number"
                min="1"
                value={meta.pageCount}
                onChange={update("pageCount")}
                placeholder="e.g. 52"
                className={inputClass}
              />
            </Field>

            <Field label="Visibility">
              <div className="flex h-10 items-center rounded-lg border border-border bg-background p-1">
                {["public", "private"].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setMeta((m) => ({ ...m, visibility: v }))}
                    className={
                      "h-full flex-1 rounded-md text-sm font-medium capitalize transition-colors " +
                      (meta.visibility === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")
                    }
                    aria-pressed={meta.visibility === v}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Description / summary" className="sm:col-span-2">
              <textarea
                value={meta.description}
                onChange={update("description")}
                rows={3}
                placeholder="Briefly describe what these notes cover…"
                className={inputClass + " resize-y"}
              />
            </Field>
          </div>

          {error ? (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
              {busy ? "Working…" : "Upload note"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"

function Field({ label, required, className = "", children }) {
  return (
    <label className={"block " + className}>
      <span className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </span>
      {children}
    </label>
  )
}
