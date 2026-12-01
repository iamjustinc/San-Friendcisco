/**
 * Applies planner schedule changes (from /api/events/changes) to the in-app
 * sample events, and remembers each change so itineraries can show "Changed".
 */
import { events } from "@/data/events"
import { formatShortDate, fromISODate } from "@/lib/dates"
import type { Plan } from "@/lib/plan"
import type { Override } from "@/lib/api"

const original = new Map(events.map((e) => [e.id, { dateISO: e.dateISO, date: e.date, time: e.time, durationMins: e.durationMins }]))
let current: Record<string, Override> = {}

export const getChange = (id: number): Override | undefined => current[id]

/** Returns true when anything visible changed. */
export function applyChanges(changes: Record<string, Override>): boolean {
  const before = JSON.stringify(current)
  current = changes
  for (const e of events) {
    const o = changes[e.id]
    const base = original.get(e.id)!
    const next = o ? { dateISO: o.dateISO, date: formatShortDate(fromISODate(o.dateISO)), time: o.time, durationMins: o.durationMins } : base
    Object.assign(e, next)
  }
  return before !== JSON.stringify(changes)
}

/** Move itinerary items to the day their event now happens on. */
export function normalizePlan(plan: Plan): Plan {
  const next: Plan = {}
  let moved = false
  for (const [iso, items] of Object.entries(plan)) {
    for (const it of items) {
      let key = iso
      if (it.kind === "event") {
        const e = events.find((x) => x.id === it.id)
        if (e && e.dateISO !== iso) {
          key = e.dateISO
          moved = true
        }
      }
      const list = (next[key] ??= [])
      if (!(it.kind === "event" && list.some((x) => x.kind === "event" && x.id === it.id))) list.push(it)
    }
  }
  return moved ? next : plan
}
