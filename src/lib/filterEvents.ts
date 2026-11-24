import type { EventItem } from "@/types"
import { type DateFilter, rangeFor } from "@/lib/dates"
import { parseClock } from "@/lib/time"

export type SortKey = "Soonest" | "Closest" | "Cheapest"
export const SORT_KEYS: SortKey[] = ["Soonest", "Closest", "Cheapest"]

export type EventFilters = {
  query?: string
  category?: string
  date?: DateFilter
  sort?: SortKey
}

const miles = (e: EventItem) => Number(e.distance.replace(/[^0-9.]/g, ""))

/** Case-insensitive match against title, place, category and description. */
export const matchesQuery = (e: EventItem, q: string) =>
  !q.trim() ||
  q
    .toLowerCase()
    .split(/\s+/)
    .every((word) =>
      `${e.title} ${e.neighborhood} ${e.venue} ${e.category} ${e.description}`
        .toLowerCase()
        .includes(word),
    )

export function filterEvents(
  list: EventItem[],
  { query = "", category = "All", date = "Anytime", sort = "Soonest" }: EventFilters,
  today = new Date(),
): EventItem[] {
  const [from, to] = rangeFor(date, today)
  const out = list.filter(
    (e) =>
      e.dateISO >= from &&
      e.dateISO <= to &&
      (category === "All" || e.category === category) &&
      matchesQuery(e, query),
  )
  const bySoonest = (a: EventItem, b: EventItem) =>
    a.dateISO.localeCompare(b.dateISO) || parseClock(a.time) - parseClock(b.time)
  return out.sort((a, b) =>
    sort === "Closest"
      ? miles(a) - miles(b) || bySoonest(a, b)
      : sort === "Cheapest"
        ? a.priceLevel - b.priceLevel || bySoonest(a, b)
        : bySoonest(a, b),
  )
}
