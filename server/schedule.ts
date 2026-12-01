/**
 * Event schedule changes + itinerary subscriptions (SCRUM-15).
 *
 * Planners reschedule an event → the override is saved first, then each
 * affected user (anyone whose synced itinerary contains the event and who
 * left an email) gets one email with the old and new schedule. Requests carry
 * a requestId so a retry never makes a second change or a second email.
 */
import { sendMail } from "./mailer.js"
import type { Store } from "./store.js"

export type Slot = { dateISO: string; time: string; durationMins: number }
export type Override = Slot & {
  eventId: number
  title: string
  previous: Slot
  version: number
  changedAt: string
}
export type Subscription = { email: string | null; eventIds: number[]; updatedAt: string }
type RequestRecord = { status: "pending" | "done"; eventId: number; version: number; result?: RescheduleResult }
export type RescheduleResult = { override: Override; emailed: number; alreadySent: number; failed: string[]; recipients: number }

export const OVERRIDES_KEY = "event-overrides"
export const SUBS_KEY = "subscriptions"
const REQUESTS_KEY = "schedule-requests"
const LEDGER_KEY = "mail-ledger"

const ISO = /^\d{4}-\d{2}-\d{2}$/
const CLOCK = /^(1[0-2]|[1-9]):[0-5]\d (AM|PM)$/
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/

export class BadRequest extends Error {
  constructor(message: string, public details?: unknown) {
    super(message)
  }
}

export function parseSlot(raw: unknown, what: string): Slot {
  const s = raw as Partial<Slot> | null
  if (!s || typeof s.dateISO !== "string" || !ISO.test(s.dateISO) || Number.isNaN(new Date(`${s.dateISO}T12:00`).getTime()))
    throw new BadRequest(`${what}: pick a valid date`)
  if (typeof s.time !== "string" || !CLOCK.test(s.time)) throw new BadRequest(`${what}: time must look like 3:00 PM`)
  if (!Number.isInteger(s.durationMins) || (s.durationMins as number) < 15 || (s.durationMins as number) > 600)
    throw new BadRequest(`${what}: duration must be 15–600 minutes`)
  return { dateISO: s.dateISO, time: s.time, durationMins: s.durationMins as number }
}

const sameSlot = (a: Slot, b: Slot) => a.dateISO === b.dateISO && a.time === b.time && a.durationMins === b.durationMins

/** "Sat, Dec 5 · 3:00 PM (2 hrs)" */
export function describeSlot(s: Slot) {
  const d = new Date(`${s.dateISO}T12:00:00Z`)
  const day = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })
  const h = s.durationMins / 60
  return `${day} · ${s.time} (${Number.isInteger(h) ? h : h.toFixed(1)} hr${h === 1 ? "" : "s"})`
}

export async function saveSubscription(store: Store, body: unknown) {
  const b = body as { deviceId?: unknown; email?: unknown; eventIds?: unknown }
  if (typeof b?.deviceId !== "string" || !/^[a-zA-Z0-9-]{8,64}$/.test(b.deviceId)) throw new BadRequest("deviceId is required")
  const email = b.email == null || b.email === "" ? null : String(b.email).trim().toLowerCase()
  if (email && !EMAIL.test(email)) throw new BadRequest("That email address doesn't look right")
  if (!Array.isArray(b.eventIds) || b.eventIds.length > 300 || !b.eventIds.every((n) => Number.isInteger(n)))
    throw new BadRequest("eventIds must be a list of event ids")
  const subs = (await store.get<Record<string, Subscription>>(SUBS_KEY)) ?? {}
  subs[b.deviceId] = { email, eventIds: [...new Set(b.eventIds as number[])], updatedAt: new Date().toISOString() }
  await store.set(SUBS_KEY, subs)
  return subs[b.deviceId]
}

function emailFor(o: Override) {
  const was = describeSlot(o.previous)
  const now = describeSlot(o)
  const subject = `Schedule change: ${o.title}`
  const text = `Heads up from San Friendcisco!\n\n"${o.title}" in your weekend plan has a new time.\n\nWas: ${was}\nNow: ${now}\n\nOpen My Weekend to see the updated itinerary.\n\n(Sample listing — San Friendcisco demo events are fictional.)`
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
  const html = `<div style="font-family:system-ui,sans-serif;color:#383447"><h2 style="margin:0 0 8px">Schedule change ✦</h2><p><b>${esc(o.title)}</b> in your weekend plan has a new time.</p><p style="padding:10px 12px;background:#ffe1ea;border-radius:8px"><s>Was: ${esc(was)}</s></p><p style="padding:10px 12px;background:#d6f3e4;border-radius:8px"><b>Now: ${esc(now)}</b></p><p>Open My Weekend to see the updated itinerary.</p><p style="color:#77717b;font-size:12px">Sample listing — San Friendcisco demo events are fictional.</p></div>`
  return { subject, text, html }
}

export async function reschedule(store: Store, env: NodeJS.ProcessEnv, eventId: number, body: unknown): Promise<RescheduleResult> {
  const b = body as { requestId?: unknown; title?: unknown; current?: unknown; next?: unknown }
  if (typeof b?.requestId !== "string" || !/^[a-zA-Z0-9-]{8,64}$/.test(b.requestId)) throw new BadRequest("requestId is required")
  if (!Number.isInteger(eventId) || eventId <= 0) throw new BadRequest("Unknown event")
  const title = typeof b.title === "string" && b.title.trim() ? b.title.trim().slice(0, 120) : `Event #${eventId}`

  const requests = (await store.get<Record<string, RequestRecord>>(REQUESTS_KEY)) ?? {}
  const prior = requests[b.requestId]
  if (prior?.status === "done" && prior.result) return prior.result // retry of a finished request: no-op
  if (prior && prior.eventId !== eventId) throw new BadRequest("requestId was already used for another event")

  const overrides = (await store.get<Record<string, Override>>(OVERRIDES_KEY)) ?? {}
  let override = overrides[eventId]

  if (!prior) {
    const next = parseSlot(b.next, "New schedule")
    const existing = override
    const current: Slot = existing ?? parseSlot(b.current, "Current schedule")
    if (sameSlot(current, next)) throw new BadRequest("That's the same schedule—change the date, time or duration")
    override = {
      eventId,
      title,
      ...next,
      previous: { dateISO: current.dateISO, time: current.time, durationMins: current.durationMins },
      version: (existing?.version ?? 0) + 1,
      changedAt: new Date().toISOString(),
    }
    // 1) persist the change, 2) remember the request, 3) only then notify
    overrides[eventId] = override
    await store.set(OVERRIDES_KEY, overrides)
    requests[b.requestId] = { status: "pending", eventId, version: override.version }
    await store.set(REQUESTS_KEY, requests)
  }
  if (!override) throw new BadRequest("Nothing to resume for this request")

  const subs = (await store.get<Record<string, Subscription>>(SUBS_KEY)) ?? {}
  const recipients = [...new Set(Object.values(subs).filter((s) => s.email && s.eventIds.includes(eventId)).map((s) => s.email!))]
  const ledger = (await store.get<Record<string, string>>(LEDGER_KEY)) ?? {}
  const mail = emailFor(override)
  let emailed = 0
  let alreadySent = 0
  const failed: string[] = []
  for (const to of recipients) {
    const key = `${eventId}:v${override.version}:${to}`
    if (ledger[key]) {
      alreadySent++
      continue
    }
    try {
      const sent = await sendMail({ to, ...mail, idempotencyKey: key.replace(/[^a-zA-Z0-9:-]/g, "-").slice(0, 250) }, store, env)
      ledger[key] = sent.id
      await store.set(LEDGER_KEY, ledger)
      emailed++
    } catch {
      failed.push(to)
    }
  }
  const result: RescheduleResult = { override, emailed, alreadySent, failed, recipients: recipients.length }
  if (!failed.length) {
    requests[b.requestId] = { status: "done", eventId, version: override.version, result }
    await store.set(REQUESTS_KEY, requests)
  }
  return result
}
