/** Client for the San Friendcisco API (/api/*). */
import { useCallback, useEffect, useState } from "react"
import { DEMO_NOTICES, type Notice, type RowError } from "../../server/notices"
import type { Override, RescheduleResult, Slot } from "../../server/schedule"

export type { Notice, RowError, Override, RescheduleResult, Slot }
export type Role = "staff" | "planner"

export class ApiError extends Error {
  constructor(message: string, public status: number, public body: Record<string, unknown> = {}) {
    super(message)
  }
  get notConfigured() {
    return this.status === 503 && !!this.body.notConfigured
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let r: Response
  try {
    r = await fetch(`/api${path}`, {
      method: init.method ?? "GET",
      credentials: "same-origin",
      headers: init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    })
  } catch {
    throw new ApiError("Couldn't reach San Friendcisco's servers—check your connection.", 0)
  }
  const body = (await r.json().catch(() => ({}))) as Record<string, unknown>
  if (!r.ok) throw new ApiError(String(body.error ?? `Request failed (${r.status})`), r.status, body)
  return body as T
}

/* ── Cross-tab "something changed" pings ───────────────────── */
const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("san-friendcisco") : null
export function announce(topic: "notices" | "events") {
  channel?.postMessage(topic)
  window.dispatchEvent(new CustomEvent(`sf-${topic}-changed`))
}
function useTopic(topic: "notices" | "events", cb: () => void) {
  useEffect(() => {
    const on = () => cb()
    const onMsg = (e: MessageEvent) => e.data === topic && cb()
    window.addEventListener(`sf-${topic}-changed`, on)
    channel?.addEventListener("message", onMsg)
    const vis = () => document.visibilityState === "visible" && cb()
    document.addEventListener("visibilitychange", vis)
    return () => {
      window.removeEventListener(`sf-${topic}-changed`, on)
      channel?.removeEventListener("message", onMsg)
      document.removeEventListener("visibilitychange", vis)
    }
  }, [topic, cb])
}

/* ── City Bulletin ─────────────────────────────────────────── */
/**
 * Prototype fallback: when no real notices are published (or storage isn't
 * configured), show the fictional demo notices — each one labelled "Demo".
 */
const DEMO_FALLBACK: Notice[] = DEMO_NOTICES.map((n, i) => ({
  ...n,
  id: `demo-${i}`,
  createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString(),
  demo: true,
}))

const SEVERITY_RANK = { urgent: 0, advisory: 1, community: 2 } as const
export const sortNotices = (list: Notice[]) =>
  [...list].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || b.createdAt.localeCompare(a.createdAt))
const activeAt = (n: Notice, now: number) => !n.expiresAt || new Date(n.expiresAt).getTime() > now

/**
 * Active notices, kept fresh: polls every 30 s, refetches when staff publish
 * or remove (same tab or another tab) and drops notices the moment they expire.
 */
export function useNotices(pollMs = 30_000, withDemo = true) {
  const [notices, setNotices] = useState<Notice[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const load = useCallback(async () => {
    try {
      const { notices } = await api<{ notices: Notice[] }>("/notices")
      setNotices(notices.length ? notices : withDemo ? DEMO_FALLBACK : [])
      setError(null)
    } catch (e) {
      setError(e instanceof ApiError && e.notConfigured ? null : (e as Error).message)
      setNotices(withDemo ? DEMO_FALLBACK : [])
    }
  }, [withDemo])
  useEffect(() => {
    load()
    const id = window.setInterval(load, pollMs)
    return () => window.clearInterval(id)
  }, [load, pollMs])
  useTopic("notices", load)
  // Tick exactly when the next notice expires so the banner updates on time
  useEffect(() => {
    const next = (notices ?? [])
      .map((n) => (n.expiresAt ? new Date(n.expiresAt).getTime() : Infinity))
      .filter((t) => t > Date.now())
      .sort((a, b) => a - b)[0]
    if (!Number.isFinite(next)) return
    const id = window.setTimeout(() => setNow(Date.now()), Math.min(next - Date.now() + 50, 2 ** 31 - 1))
    return () => window.clearTimeout(id)
  }, [notices, now])
  const active = notices ? sortNotices(notices.filter((n) => activeAt(n, now))) : null
  return { notices: active, error, reload: load }
}

/* ── Event schedule changes ─────────────────────────────────── */
export function useEventChanges(onChanges: (c: Record<string, Override>) => void, pollMs = 60_000) {
  const load = useCallback(async () => {
    try {
      const { changes } = await api<{ changes: Record<string, Override> }>("/events/changes")
      onChanges(changes)
    } catch {
      /* offline or not configured: keep the sample schedule */
    }
  }, [onChanges])
  useEffect(() => {
    load()
    const id = window.setInterval(load, pollMs)
    return () => window.clearInterval(id)
  }, [load, pollMs])
  useTopic("events", load)
}

/* ── Itinerary sync (who should hear about schedule changes) ── */
const DEVICE_KEY = "sf-device"
const EMAIL_KEY = "sf-notify-email"
export function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY)
    if (!id) {
      id = crypto.randomUUID()
      localStorage.setItem(DEVICE_KEY, id)
    }
    return id
  } catch {
    return "anonymous-device"
  }
}
export const getNotifyEmail = () => {
  try {
    return localStorage.getItem(EMAIL_KEY) ?? ""
  } catch {
    return ""
  }
}
export const setNotifyEmail = (email: string) => {
  try {
    email ? localStorage.setItem(EMAIL_KEY, email) : localStorage.removeItem(EMAIL_KEY)
  } catch {
    /* ignore */
  }
}

/**
 * Sync the itinerary's event ids. Resolves "local" when the server has no
 * storage configured (the itinerary still lives on this device).
 */
export async function syncItinerary(eventIds: number[], email = getNotifyEmail()): Promise<"synced" | "local"> {
  try {
    await api("/itinerary", { method: "PUT", body: { deviceId: deviceId(), email: email || null, eventIds } })
    return "synced"
  } catch (e) {
    if (e instanceof ApiError && e.notConfigured) return "local"
    throw e
  }
}
