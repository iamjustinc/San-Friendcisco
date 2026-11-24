export type Page =
  | "home"
  | "discover"
  | "detail"
  | "planner"
  | "generator"
  | "friends"
  | "map"
  | "profile"

export type LatLng = { lat: number; lng: number }

export type Category =
  | "Food & Drinks"
  | "Music"
  | "Art"
  | "Outdoors"
  | "Nightlife"
  | "Markets"
  | "Wellness"
  | "Community"
  | "Hidden Gems"

/**
 * A demo event. These are fictional sample listings placed at real
 * San Francisco locations (approximate coordinates) — not live data.
 */
export type EventItem = LatLng & {
  id: number
  title: string
  /** Local date, "YYYY-MM-DD". */
  dateISO: string
  /** Display date, e.g. "Sat, Jun 14". */
  date: string
  /** Start time, e.g. "3:00 PM". */
  time: string
  durationMins: number
  neighborhood: string
  /** Place name shown on detail pages (a real public place or a fictional venue). */
  venue: string
  price: string
  /** 0 free · 1 $ · 2 $$ · 3 $$$ */
  priceLevel: 0 | 1 | 2 | 3
  category: Category
  icon: string
  color: string
  image: string
  description: string
  /** Whether the event mostly happens indoors or outdoors (drives weather advice). */
  setting: "indoor" | "outdoor"
  /** Vibes this event was hand-tagged for. */
  vibes: ("cozy" | "artsy" | "foodie" | "main" | "outdoorsy")[]
  /** Straight-line distance label from the reference point, e.g. "~1.2 mi away". */
  distance: string
}

