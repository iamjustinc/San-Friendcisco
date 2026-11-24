import type { EventItem } from "@/types"
import { eventById, events } from "@/data/events"
import { addDays, fromISODate, toISODate, upcomingWeekend } from "@/lib/dates"
import { parseClock } from "@/lib/time"
import { recommendDay } from "@/lib/recommend"

/** A stop on a plan: a sample event, or something the user typed in themselves. */
export type PlanItem =
  | { kind: "event"; id: number }
  | { kind: "custom"; key: string; title: string; time: string; durationMins: number }

/** Itinerary keyed by local date ("YYYY-MM-DD"). */
export type Plan = Record<string, PlanItem[]>

/** A plan item resolved to concrete times for display. */
export type Stop = {
  key: string
  item: PlanItem
  title: string
  time: string
  durationMins: number
  start: number
  end: number
  event?: EventItem
}

export const itemKey = (i: PlanItem) => (i.kind === "event" ? `e${i.id}` : i.key)

export function resolve(item: PlanItem): Stop | undefined {
  if (item.kind === "event") {
    const event = eventById(item.id)
    if (!event) return undefined
    const start = parseClock(event.time)
    return {
      key: itemKey(item),
      item,
      title: event.title,
      time: event.time,
      durationMins: event.durationMins,
      start,
      end: start + event.durationMins,
      event,
    }
  }
  const start = parseClock(item.time)
  if (Number.isNaN(start)) return undefined
  return {
    key: item.key,
    item,
    title: item.title,
    time: item.time,
    durationMins: item.durationMins,
    start,
    end: start + item.durationMins,
  }
}

/** Stops for a date, in time order. */
export const stopsFor = (plan: Plan, dateISO: string): Stop[] =>
  (plan[dateISO] ?? [])
    .map(resolve)
    .filter((s): s is Stop => !!s)
    .sort((a, b) => a.start - b.start || a.title.localeCompare(b.title))

/** Keys of stops whose time windows overlap another stop. */
export function overlappingKeys(stops: Stop[]): Map<string, string> {
  const out = new Map<string, string>()
  for (let i = 0; i < stops.length; i++)
    for (let j = i + 1; j < stops.length; j++)
      if (stops[j].start < stops[i].end && stops[i].start < stops[j].end) {
        if (!out.has(stops[i].key)) out.set(stops[i].key, stops[j].title)
        if (!out.has(stops[j].key)) out.set(stops[j].key, stops[i].title)
      }
  return out
}

export const plannedEventIds = (plan: Plan) =>
  Object.values(plan).flatMap((items) =>
    items.flatMap((i) => (i.kind === "event" ? [i.id] : [])),
  )

export const isWeekendDate = (dateISO: string) => {
  const d = fromISODate(dateISO).getDay()
  return d === 0 || d === 6
}

/** Weekends (Saturday ISO dates) that have sample events, starting with the upcoming one. */
export function plannableWeekends(today = new Date()): string[] {
  const first = upcomingWeekend(today).saturday
  const lastEvent = events.at(-1)?.dateISO ?? toISODate(first)
  const out: string[] = []
  for (let d = first; toISODate(d) <= lastEvent; d = addDays(d, 7)) out.push(toISODate(d))
  return out.length ? out : [toISODate(first)]
}

/** "2:30 PM" from an <input type="time"> value like "14:30". */
export function clockFromInput(v: string) {
  const [h, m] = v.split(":").map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return ""
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`
}

/** "14:30" for an <input type="time"> from "2:30 PM". */
export function inputFromClock(t: string) {
  const mins = parseClock(t)
  if (Number.isNaN(mins)) return ""
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`
}

export const formatClock = (mins: number) =>
  clockFromInput(`${Math.floor(mins / 60) % 24}:${mins % 60}`)

/**
 * Upgrade the Phase-1 shape `{ saturday: number[], sunday: number[] }`
 * to date-keyed plan items on the upcoming weekend.
 */
export function migratePlan(raw: unknown, today = new Date()): Plan {
  if (!raw || typeof raw !== "object") return {}
  const r = raw as Record<string, unknown>
  if (Array.isArray(r.saturday) || Array.isArray(r.sunday)) {
    const { saturday, sunday } = upcomingWeekend(today)
    const toItems = (v: unknown) =>
      (Array.isArray(v) ? v : [])
        .filter((id): id is number => typeof id === "number" && !!eventById(id))
        .map((id) => ({ kind: "event" as const, id }))
    return { [toISODate(saturday)]: toItems(r.saturday), [toISODate(sunday)]: toItems(r.sunday) }
  }
  return raw as Plan
}

/** Starter plan for first-time visitors: a few sample events this weekend. */
export function starterPlan(today = new Date()): Plan {
  const { saturday, sunday } = upcomingWeekend(today)
  // A small, conflict-free cozy sample so first-time visitors see a real plan.
  const pick = (iso: string, n: number) =>
    recommendDay({ dateISO: iso, vibe: "cozy", count: n, pool: events }).map((sug) => ({
      kind: "event" as const,
      id: sug.event.id,
    }))
  return { [toISODate(saturday)]: pick(toISODate(saturday), 3), [toISODate(sunday)]: pick(toISODate(sunday), 1) }
}
