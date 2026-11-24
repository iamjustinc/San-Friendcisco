import { eventById } from "@/data/events"
import { type Plan, type PlanItem, itemKey } from "@/lib/plan"
import { parseClock } from "@/lib/time"
import { absoluteUrl } from "@/lib/share"

/**
 * Phase 7 — share a weekend plan as a link, no backend required.
 * The plan travels inside the URL (base64url JSON). Anything decoded from a
 * link is untrusted, so it is validated strictly before being shown.
 */
export type SharedPlan = { v: 1; from?: string; days: Plan }

const MAX_DAYS = 4
const MAX_ITEMS = 12
const MAX_TITLE = 60
const MAX_NAME = 30
const ISO = /^\d{4}-\d{2}-\d{2}$/
const CLOCK = /^(1[0-2]|[1-9]):[0-5]\d (AM|PM)$/

const toB64Url = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")

const fromB64Url = (s: string) => {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/")
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

/** Compact wire format: [id] for events, [title, time, mins] for custom stops. */
type WireItem = number | [string, string, number]

export function encodePlan(days: Plan, from?: string): string {
  const wire: Record<string, WireItem[]> = {}
  for (const [iso, items] of Object.entries(days)) {
    if (!items.length) continue
    wire[iso] = items.map((i) => (i.kind === "event" ? i.id : [i.title, i.time, i.durationMins]))
  }
  return toB64Url(JSON.stringify({ v: 1, f: from?.slice(0, MAX_NAME), d: wire }))
}

export const shareLink = (days: Plan, from?: string) =>
  absoluteUrl(`/shared?p=${encodePlan(days, from)}`)

function cleanText(s: unknown, max: number) {
  if (typeof s !== "string") return undefined
  // Strip control characters; React escapes the rest when rendering.
  const t = s.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max)
  return t || undefined
}

/** Decode + validate a shared plan. Returns null for anything malformed. */
export function decodePlan(param: string | null): SharedPlan | null {
  if (!param || param.length > 4000) return null
  let raw: unknown
  try {
    raw = JSON.parse(fromB64Url(param))
  } catch {
    return null
  }
  if (!raw || typeof raw !== "object") return null
  const { v, f, d } = raw as { v?: unknown; f?: unknown; d?: unknown }
  if (v !== 1 || !d || typeof d !== "object" || Array.isArray(d)) return null
  const entries = Object.entries(d as Record<string, unknown>).slice(0, MAX_DAYS)
  const days: Plan = {}
  let n = 0
  for (const [iso, list] of entries) {
    if (!ISO.test(iso) || !Array.isArray(list)) continue
    const items: PlanItem[] = []
    for (const w of list.slice(0, MAX_ITEMS)) {
      if (typeof w === "number" && Number.isInteger(w) && eventById(w)?.dateISO === iso) {
        items.push({ kind: "event", id: w })
      } else if (Array.isArray(w) && w.length === 3) {
        const title = cleanText(w[0], MAX_TITLE)
        const time = typeof w[1] === "string" && CLOCK.test(w[1]) ? w[1] : undefined
        const mins = typeof w[2] === "number" && Number.isInteger(w[2]) && w[2] >= 15 && w[2] <= 480 ? w[2] : undefined
        if (title && time && mins && !Number.isNaN(parseClock(time)))
          items.push({ kind: "custom", key: `s${n++}`, title, time, durationMins: mins })
      }
    }
    if (items.length) days[iso] = items
  }
  if (!Object.keys(days).length) return null
  return { v: 1, from: cleanText(f, MAX_NAME), days }
}

/** Merge a shared plan into the user's plan without duplicates. */
export function mergeShared(mine: Plan, shared: Plan, mode: "add" | "replace"): { plan: Plan; added: number } {
  const next: Plan = { ...mine }
  let added = 0
  const stamp = Date.now().toString(36)
  for (const [iso, items] of Object.entries(shared)) {
    const base = mode === "replace" ? [] : [...(next[iso] ?? [])]
    const have = new Set(base.map(itemKey))
    const haveCustom = new Set(
      base.flatMap((i) => (i.kind === "custom" ? [`${i.title}|${i.time}`] : [])),
    )
    for (const it of items) {
      if (it.kind === "event") {
        if (have.has(itemKey(it))) continue
        base.push(it)
      } else {
        if (haveCustom.has(`${it.title}|${it.time}`)) continue
        base.push({ ...it, key: `c${stamp}${added}` })
      }
      added++
    }
    next[iso] = base
  }
  return { plan: next, added }
}
