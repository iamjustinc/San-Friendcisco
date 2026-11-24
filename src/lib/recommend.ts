import type { Category, EventItem } from "@/types"
import { upcomingEvents } from "@/data/events"
import { toISODate, upcomingWeekend } from "@/lib/dates"
import { parseClock } from "@/lib/time"

/** Which categories each vibe leans toward (sample recommendation logic). */
const VIBE_CATEGORIES: Record<string, Category[]> = {
  "Cozy & Chill": ["Wellness", "Markets", "Community", "Food & Drinks"],
  "Artsy Adventure": ["Art", "Hidden Gems", "Markets", "Music"],
  "Foodie Day": ["Food & Drinks", "Markets", "Nightlife"],
  "Main Character Energy": ["Nightlife", "Music", "Hidden Gems", "Art"],
  Outdoorsy: ["Outdoors", "Wellness", "Community"],
}

const vibeKey = (vibe: string) => vibe.replace(/\s*[^\w\s&].*$/u, "").trim()

/** Demo events on this weekend's Saturday or Sunday. */
export function weekendDayEvents(day: "saturday" | "sunday", today = new Date()) {
  const iso = toISODate(upcomingWeekend(today)[day])
  return upcomingEvents.filter((e) => e.dateISO === iso)
}

/** Rank candidates by vibe fit and budget, then return up to `count` in time order. */
export function pickPlan(
  pool: EventItem[],
  vibe: string,
  maxPriceLevel: number,
  count = 3,
  random = Math.random,
): EventItem[] {
  const liked = VIBE_CATEGORIES[vibeKey(vibe)]
  const scored = pool
    .filter((e) => e.priceLevel <= maxPriceLevel)
    .map((e) => ({
      e,
      score: (liked ? (liked.includes(e.category) ? 2 : 0) : 0) + random(),
    }))
    .sort((a, b) => b.score - a.score)
  const chosen: EventItem[] = []
  for (const { e } of scored) {
    // avoid overlapping time windows within the plan
    const start = parseClock(e.time)
    const clash = chosen.some((c) => {
      const cs = parseClock(c.time)
      return start < cs + c.durationMins && cs < start + e.durationMins
    })
    if (!clash) chosen.push(e)
    if (chosen.length === count) break
  }
  return chosen.sort((a, b) => parseClock(a.time) - parseClock(b.time))
}
