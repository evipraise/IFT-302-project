// Human readable file size from bytes.
export function formatBytes(bytes) {
  const n = Number(bytes) || 0
  if (n < 1024) return `${n} B`
  const units = ["KB", "MB", "GB"]
  let value = n / 1024
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i++
  }
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`
}

// Friendly relative-ish date.
export function formatDate(value) {
  if (!value) return ""
  const d = new Date(value)
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
}

// Build a comma-tag list into a clean array.
export function normalizeTags(input) {
  if (Array.isArray(input)) return input
  return String(input || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
}
