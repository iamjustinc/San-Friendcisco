import type { Category, EventItem } from "@/types"
import { upcomingEvents } from "@/data/events"
import { toISODate, upcomingWeekend } from "@/lib/dates"
import { straightLineMiles } from "@/lib/geo"
import { parseClock } from "@/lib/time"
import type { Stop } from "@/lib/plan"
import { type VibeId, vibeFromLabel } from "@/lib/vibes"
import { type DayForecast, isRough } from "@/lib/weather"

/** Categories each vibe leans toward, strongest first (sample recommendation logic). */
const VIBE_CATEGORIES: Record<Exclude<VibeId, "surprise">, Category[]> = {
  cozy: ["Wellness", "Community", "Hidden Gems", "Markets", "Food & Drinks"],
  artsy: ["Art", "Markets", "Hidden Gems", "Music"],
  foodie: ["Food & Drinks", "Markets", "Nightlife"],
  main: ["Hidden Gems", "Nightlife", "Music", "Outdoors"],
  outdoorsy: ["Outdoors", "Wellness", "Community"],
}

const DAY_START = 7 * 60
const DAY_END = 23 * 60

/** When the user is free (Phase 6 personalization). */
export type TimeWindow = "all" | "morning" | "afternoon" | "evening"
export const WINDOWS: Record<TimeWindow, { label: string; icon: string; from: number; to: number }> = {
  all: { label: "All day", icon: "☀", from: DAY_START, to: DAY_END },
  morning: { label: "Morning", icon: "🌅", from: DAY_START, to: 13 * 60 },
  afternoon: { label: "Afternoon", icon: "🌤", from: 11 * 60 + 30, to: 18 * 60 + 30 },
  evening: { label: "Evening", icon: "🌙", from: 16 * 60 + 30, to: DAY_END },
}

/** Saved personalization: budget cap, availability and interests. */
export type Prefs = { budget: number; window: TimeWindow; interests: Category[] }
export const DEFAULT_PREFS: Prefs = { budget: 3, window: "all", interests: [] }

/** Deterministic PRNG so "Shuffle" is reproducible per seed. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Rough travel allowance between two places (not a route time): 15 min + ~12 min per straight-line mile. */
export function travelBuffer(a?: EventItem, b?: EventItem) {
  if (!a || !b) return 10
  return Math.round(15 + straightLineMiles(a, b) * 12)
}

export type Slot = { start: number; end: number; event?: EventItem }

export const slotOf = (e: EventItem): Slot => {
  const start = parseClock(e.time)
  return { start, end: start + e.durationMins, event: e }
}

/** True if the slots, in time order, never overlap and leave room to travel. */
export function feasible(slots: Slot[]) {
  const s = [...slots].sort((a, b) => a.start - b.start)
  for (let i = 0; i < s.length; i++) {
    if (s[i].start < DAY_START || s[i].end > DAY_END) return false
    if (i > 0 && s[i].start < s[i - 1].end + travelBuffer(s[i - 1].event, s[i].event)) return false
  }
  return true
}

/**
 * Can `cand` be added without overlapping (incl. travel buffer) anything already
 * scheduled? Existing stops are not required to fit each other.
 */
export function fits(scheduled: Slot[], cand: Slot, window: TimeWindow = "all") {
  const w = WINDOWS[window]
  if (cand.start < w.from || cand.end > w.to) return false
  return scheduled.every((s) =>
    cand.start >= s.start
      ? cand.start >= s.end + travelBuffer(s.event, cand.event)
      : cand.end + travelBuffer(cand.event, s.event) <= s.start,
  )
}

export type Suggestion = { event: EventItem; reason: string }

export function scoreEvent(
  e: EventItem,
  vibe: VibeId,
  weather: DayForecast | undefined,
  rand: () => number,
  interests: Category[] = [],
): { score: number; reason: string } {
  let score = 0
  let reason = ""
  const loved = interests.includes(e.category)
  if (vibe === "surprise") {
    score = rand() * 5
    reason = "A wildcard pick"
  } else {
    const cats = VIBE_CATEGORIES[vibe]
    const idx = cats.indexOf(e.category)
    if (e.vibes.includes(vibe)) {
      score += 5
      reason = "Perfect for this vibe"
    }
    if (idx >= 0) {
      score += (cats.length - idx) * 0.5
      reason ||= `A ${e.category.toLowerCase()} favorite`
    } else if (!e.vibes.includes(vibe)) score -= 1.5
    if (vibe === "outdoorsy" && e.setting === "indoor") score -= 2
    score += rand() * 1.2
  }
  if (weather) {
    if (isRough(weather.kind)) {
      if (e.setting === "outdoor") {
        score -= 3.5
        reason = "Bring a raincoat—outdoorsy and brave!"
      }
      else {
        score += 0.75
        reason = `Indoor pick for a ${weather.kind} day`
      }
    } else if ((weather.kind === "sunny" || weather.kind === "pleasant") && e.setting === "outdoor") {
      score += 1
      if (vibe !== "surprise") reason = `Made for ${weather.kind} weather`
    }
  }
  if (loved) {
    score += 3
    if (!reason.startsWith("Indoor")) reason = "Matches your interests"
  }
  return { score, reason: reason || "Fits nicely into your day" }
}

export type RecommendOptions = {
  dateISO: string
  vibe: VibeId
  weather?: DayForecast
  /** 0–3; events above this price level are skipped. */
  maxPriceLevel?: number
  /** Stops already on the plan for that day — suggestions must fit around them. */
  existing?: Stop[]
  seed?: number
  count?: number
  pool?: EventItem[]
  /** Phase 6 personalization. */
  window?: TimeWindow
  interests?: Category[]
}

/** Build a themed, conflict-free, chronological itinerary for one day. */
export function recommendDay({
  dateISO,
  vibe,
  weather,
  maxPriceLevel = 3,
  existing = [],
  seed = 1,
  count = 4,
  pool = upcomingEvents,
  window = "all",
  interests = [],
}: RecommendOptions): Suggestion[] {
  const rand = rng(seed * 7919 + dateISO.split("-").reduce((a, n) => a * 31 + Number(n), 0))
  const taken = new Set(existing.flatMap((s) => (s.event ? [s.event.id] : [])))
  const fixed: Slot[] = existing.map((s) => ({ start: s.start, end: s.end, event: s.event }))
  const ranked = pool
    .filter((e) => e.dateISO === dateISO && !taken.has(e.id) && e.priceLevel <= maxPriceLevel)
    .map((e) => ({ e, ...scoreEvent(e, vibe, weather, rand, interests) }))
    .sort((a, b) => b.score - a.score)

  const chosen: Suggestion[] = []
  const perCategory = new Map<string, number>()
  const cap = vibe === "surprise" ? 1 : 2
  const rough = !!weather && isRough(weather.kind)
  let outdoorPicks = 0
  for (const { e, reason, score } of ranked) {
    if (chosen.length >= count) break
    if (vibe !== "surprise" && score < 1 && chosen.length >= 2) break
    if ((perCategory.get(e.category) ?? 0) >= cap) continue
    // Rough weather: no outdoor plans, except one brave pick for Outdoorsy.
    if (rough && e.setting === "outdoor") {
      if (vibe !== "outdoorsy" || outdoorPicks >= 1) continue
      outdoorPicks++
    }
    if (!fits([...fixed, ...chosen.map((c) => slotOf(c.event))], slotOf(e), window)) continue
    chosen.push({ event: e, reason })
    perCategory.set(e.category, (perCategory.get(e.category) ?? 0) + 1)
  }
  return chosen.sort((a, b) => parseClock(a.event.time) - parseClock(b.event.time))
}

/** An indoor event that could replace an outdoor stop on a rough-weather day. */
export function indoorAlternative(stop: Stop, dayStops: Stop[], pool = upcomingEvents) {
  if (!stop.event) return undefined
  const others = dayStops.filter((s) => s.key !== stop.key)
  const taken = new Set(dayStops.flatMap((s) => (s.event ? [s.event.id] : [])))
  const fixed: Slot[] = others.map((s) => ({ start: s.start, end: s.end, event: s.event }))
  return pool
    .filter(
      (e) =>
        e.dateISO === stop.event!.dateISO &&
        e.setting === "indoor" &&
        !taken.has(e.id) &&
        fits(fixed, slotOf(e)),
    )
    .sort(
      (a, b) =>
        Math.abs(parseClock(a.time) - stop.start) - Math.abs(parseClock(b.time) - stop.start) ||
        straightLineMiles(stop.event!, a) - straightLineMiles(stop.event!, b),
    )[0]
}

/** Demo events on this weekend's Saturday or Sunday. */
export function weekendDayEvents(day: "saturday" | "sunday", today = new Date()) {
  const iso = toISODate(upcomingWeekend(today)[day])
  return upcomingEvents.filter((e) => e.dateISO === iso)
}

/** Generator page helper: themed Saturday plan from a vibe label and budget. */
export function pickPlan(
  pool: EventItem[],
  vibeLabel: string,
  maxPriceLevel: number,
  count = 3,
  random = Math.random,
): EventItem[] {
  const dateISO = pool[0]?.dateISO
  if (!dateISO) return []
  return recommendDay({
    dateISO,
    vibe: vibeFromLabel(vibeLabel),
    maxPriceLevel,
    count,
    pool,
    seed: Math.floor(random() * 1e6),
  }).map((s) => s.event)
}
