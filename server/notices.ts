/** City Bulletin notices (SCRUM-10). */
export type Severity = "urgent" | "advisory" | "community"
export const SEVERITIES: Severity[] = ["urgent", "advisory", "community"]
export const SEVERITY_RANK: Record<Severity, number> = { urgent: 0, advisory: 1, community: 2 }

export type Notice = {
  id: string
  title: string
  message: string
  severity: Severity
  createdAt: string
  expiresAt: string | null
  /** Fictional demo content — labelled in the UI, never seeded in production. */
  demo?: boolean
}

export type NoticeInput = { title?: unknown; message?: unknown; severity?: unknown; expiresAt?: unknown }
export type RowError = { row: number; field: "title" | "message" | "severity" | "expiresAt" | "row"; message: string }

export const NOTICE_KEY = "notices"
export const MAX_BATCH = 10
export const LIMITS = { title: [3, 80], message: [5, 400] } as const

/** Validate a whole batch; returns clean notices or every row error. */
export function validateBatch(rows: unknown, now = new Date()): { ok: true; rows: Omit<Notice, "id" | "createdAt">[] } | { ok: false; errors: RowError[] } {
  if (!Array.isArray(rows) || rows.length === 0) return { ok: false, errors: [{ row: 0, field: "row", message: "Add at least one notice." }] }
  if (rows.length > MAX_BATCH) return { ok: false, errors: [{ row: 0, field: "row", message: `Up to ${MAX_BATCH} notices per batch.` }] }
  const errors: RowError[] = []
  const clean: Omit<Notice, "id" | "createdAt">[] = []
  rows.forEach((raw: NoticeInput, i) => {
    const row = i + 1
    const title = typeof raw?.title === "string" ? raw.title.trim() : ""
    const message = typeof raw?.message === "string" ? raw.message.trim() : ""
    if (title.length < LIMITS.title[0] || title.length > LIMITS.title[1])
      errors.push({ row, field: "title", message: `Title needs ${LIMITS.title[0]}–${LIMITS.title[1]} characters.` })
    if (message.length < LIMITS.message[0] || message.length > LIMITS.message[1])
      errors.push({ row, field: "message", message: `Message needs ${LIMITS.message[0]}–${LIMITS.message[1]} characters.` })
    const severity = SEVERITIES.includes(raw?.severity as Severity) ? (raw.severity as Severity) : null
    if (!severity) errors.push({ row, field: "severity", message: "Pick Urgent, Advisory or Community." })
    let expiresAt: string | null = null
    if (raw?.expiresAt != null && raw.expiresAt !== "") {
      const d = new Date(String(raw.expiresAt))
      if (Number.isNaN(d.getTime())) errors.push({ row, field: "expiresAt", message: "That expiration isn't a valid date and time." })
      else if (d <= now) errors.push({ row, field: "expiresAt", message: "Expiration must be in the future." })
      else expiresAt = d.toISOString()
    }
    if (severity) clean.push({ title, message, severity, expiresAt })
  })
  return errors.length ? { ok: false, errors } : { ok: true, rows: clean }
}

export const isActive = (n: Notice, now = new Date()) => !n.expiresAt || new Date(n.expiresAt) > now

/** Severity first (Urgent → Advisory → Community), newest first within each. */
export const sortNotices = (list: Notice[]) =>
  [...list].sort(
    (a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || b.createdAt.localeCompare(a.createdAt),
  )

/** Fictional notices for local demos only (route refuses them in production). */
export const DEMO_NOTICES: Omit<Notice, "id" | "createdAt">[] = [
  { title: "DEMO: Fog-storm warning for the Sunset", message: "Fictional demo alert: extra-thick fog and gusty winds expected near Ocean Beach this evening. Bring layers and skip the cliff trails.", severity: "urgent", expiresAt: null, demo: true },
  { title: "Valencia St closed for the bike parade", message: "Valencia between 16th and 24th is car-free Saturday 10 AM–4 PM. Muni 14 and 49 detour via Mission.", severity: "advisory", expiresAt: null, demo: true },
  { title: "New café on Clement: The Foggy Bean", message: "Opening weekend pastries are half off for anyone carrying a library card. Cozy corner seats, very good cocoa.", severity: "community", expiresAt: null, demo: true },
]
