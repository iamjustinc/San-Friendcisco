import type { EventItem } from "@/types"

/** "3:00 PM" -> minutes after midnight. */
export function parseClock(t: string): number {
  const m = t.trim().match(/^(\d{1,2}):(\d{2})\s*([AP]M)$/i)
  if (!m) return NaN
  let h = Number(m[1]) % 12
  if (m[3].toUpperCase() === "PM") h += 12
  return h * 60 + Number(m[2])
}

export const formatDuration = (mins: number) => {
  const h = mins / 60
  return `${Number.isInteger(h) ? h : h.toFixed(1)} hr${h === 1 ? "" : "s"}`
}

/** Pairs of events on the same day whose sample time windows overlap. */
export function findOverlaps(list: EventItem[]): [EventItem, EventItem][] {
  const sorted = [...list].sort((a, b) => parseClock(a.time) - parseClock(b.time))
  const out: [EventItem, EventItem][] = []
  for (let i = 0; i < sorted.length; i++)
    for (let j = i + 1; j < sorted.length; j++) {
      const endI = parseClock(sorted[i].time) + sorted[i].durationMins
      if (parseClock(sorted[j].time) < endI) out.push([sorted[i], sorted[j]])
    }
  return out
}
