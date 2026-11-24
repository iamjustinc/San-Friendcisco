/** Local-date helpers. All dates are plain "YYYY-MM-DD" strings in local time. */

export const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate())

export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

export const toISODate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

export const fromISODate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number)
  return new Date(y, m - 1, d)
}

/** Monday of the week containing `d`. */
export const startOfWeek = (d: Date) => addDays(startOfDay(d), -((d.getDay() + 6) % 7))

/** "Sat, Jun 14" */
export const formatShortDate = (d: Date) =>
  d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })

/** "Saturday, June 14" */
export const formatLongDate = (d: Date) =>
  d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })

const monthDay = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" })

/** "Jun 14–15" or "Jun 30–Jul 1" */
export const formatRange = (a: Date, b: Date) =>
  a.getMonth() === b.getMonth()
    ? `${monthDay(a)}–${b.getDate()}`
    : `${monthDay(a)}–${monthDay(b)}`

/** The upcoming Saturday and Sunday (today counts if it is already the weekend). */
export function upcomingWeekend(today = new Date()) {
  const t = startOfDay(today)
  const dow = t.getDay() // 0 Sun … 6 Sat
  const saturday = dow === 0 ? addDays(t, -1) : addDays(t, 6 - dow)
  return { saturday, sunday: addDays(saturday, 1) }
}

export type DateFilter = "Today" | "Tomorrow" | "This Weekend" | "Next Week" | "Anytime"

export const DATE_FILTERS: DateFilter[] = [
  "Today",
  "Tomorrow",
  "This Weekend",
  "Next Week",
  "Anytime",
]

/** Inclusive [from, to] ISO range for a date filter, never earlier than today. */
export function rangeFor(filter: DateFilter, today = new Date()): [string, string] {
  const t = startOfDay(today)
  const { saturday, sunday } = upcomingWeekend(t)
  const nextMon = addDays(startOfWeek(t), 7)
  switch (filter) {
    case "Today":
      return [toISODate(t), toISODate(t)]
    case "Tomorrow":
      return [toISODate(addDays(t, 1)), toISODate(addDays(t, 1))]
    case "This Weekend":
      return [toISODate(saturday < t ? t : saturday), toISODate(sunday)]
    case "Next Week":
      return [toISODate(nextMon), toISODate(addDays(nextMon, 6))]
    case "Anytime":
      return [toISODate(t), "9999-12-31"]
  }
}

/** Short caption under each date tab, e.g. "Fri 13" or "14–15". */
export function captionFor(filter: DateFilter, today = new Date()) {
  const [a, b] = rangeFor(filter, today)
  const from = fromISODate(a)
  if (filter === "Anytime") return "Next 4 wks"
  if (a === b)
    return `${from.toLocaleDateString("en-US", { weekday: "short" })} ${from.getDate()}`
  return formatRange(from, fromISODate(b))
}
