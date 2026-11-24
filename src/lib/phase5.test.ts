import { describe, expect, it } from "vitest"
import { events } from "@/data/events"
import { addDays, toISODate, upcomingWeekend } from "@/lib/dates"
import { type Stop, resolve } from "@/lib/plan"
import { feasible, indoorAlternative, recommendDay, travelBuffer } from "@/lib/recommend"
import { parseClock } from "@/lib/time"
import { VIBES } from "@/lib/vibes"
import { type DayForecast, classify, forecastFor, parseForecast } from "@/lib/weather"

const { saturday, sunday } = upcomingWeekend()
const weekendDates = [0, 1, 2, 3].flatMap((w) => [
  toISODate(addDays(saturday, w * 7)),
  toISODate(addDays(sunday, w * 7)),
])
const rainy: DayForecast = { dateISO: "", code: 63, high: 57, low: 50, precip: 90, wind: 12, condition: "Rain", kind: "rainy", icon: "☂" }
const sunny: DayForecast = { dateISO: "", code: 0, high: 70, low: 55, precip: 0, wind: 6, condition: "Clear skies", kind: "sunny", icon: "☀" }

const slots = (ids: number[]) =>
  ids.map((id) => events.find((e) => e.id === id)!).map((e) => ({ start: parseClock(e.time), end: parseClock(e.time) + e.durationMins, event: e }))

describe("vibe recommendations", () => {
  for (const dateISO of weekendDates) {
    it(`six vibes give distinct, valid plans on ${dateISO}`, () => {
      const plans = VIBES.map((v) => recommendDay({ dateISO, vibe: v.id, pool: events }).map((s) => s.event.id))
      for (const p of plans) {
        expect(p.length).toBeGreaterThanOrEqual(2)
        expect(feasible(slots(p))).toBe(true) // no overlaps, travel buffer respected
        const times = p.map((id) => parseClock(events.find((e) => e.id === id)!.time))
        expect([...times].sort((a, b) => a - b)).toEqual(times) // chronological
      }
      // every themed vibe differs from every other themed vibe
      const themed = plans.slice(0, 5).map((p) => [...p].sort().join())
      expect(new Set(themed).size).toBe(5)
      // and Surprise Me changes with the seed
      const s1 = recommendDay({ dateISO, vibe: "surprise", seed: 1, pool: events }).map((s) => s.event.id).join()
      const s2 = recommendDay({ dateISO, vibe: "surprise", seed: 2, pool: events }).map((s) => s.event.id).join()
      const s3 = recommendDay({ dateISO, vibe: "surprise", seed: 3, pool: events }).map((s) => s.event.id).join()
      expect(new Set([s1, s2, s3]).size).toBeGreaterThan(1)
    })
  }

  it("leans indoors when it rains and outdoors when sunny", () => {
    let wetOutdoor = 0
    let dryOutdoor = 0
    for (const dateISO of weekendDates)
      for (const v of VIBES) {
        wetOutdoor += recommendDay({ dateISO, vibe: v.id, weather: rainy, pool: events }).filter((s) => s.event.setting === "outdoor").length
        dryOutdoor += recommendDay({ dateISO, vibe: v.id, weather: sunny, pool: events }).filter((s) => s.event.setting === "outdoor").length
      }
    expect(wetOutdoor).toBeLessThan(dryOutdoor / 3)
  })

  it("fits around existing stops and keeps custom stops untouched", () => {
    const dateISO = weekendDates[0]
    const custom = resolve({ kind: "custom", key: "c1", title: "Nap", time: "1:00 PM", durationMins: 120 })!
    const recs = recommendDay({ dateISO, vibe: "foodie", existing: [custom], pool: events })
    for (const r of recs) {
      const s = parseClock(r.event.time)
      expect(s + r.event.durationMins <= custom.start - 10 || s >= custom.end + 10).toBe(true)
    }
  })

  it("travel buffer grows with distance", () => {
    const [a, b] = [events.find((e) => e.id === 1)!, events.find((e) => e.id === 77)!]
    expect(travelBuffer(a, a)).toBe(15)
    expect(travelBuffer(a, b)).toBeGreaterThan(40)
  })

  it("suggests an indoor alternative for an outdoor stop", () => {
    const picnic = resolve({ kind: "event", id: 1 }) as Stop
    const alt = indoorAlternative(picnic, [picnic], events)
    expect(alt?.setting).toBe("indoor")
    expect(alt?.dateISO).toBe(picnic.event!.dateISO)
  })
})

describe("weather", () => {
  it("classifies Open-Meteo codes for planning", () => {
    expect(classify({ code: 61, high: 58, precip: 80, wind: 10 })).toBe("rainy")
    expect(classify({ code: 0, high: 72, precip: 0, wind: 5 })).toBe("sunny")
    expect(classify({ code: 2, high: 50, precip: 5, wind: 5 })).toBe("cold")
    expect(classify({ code: 3, high: 63, precip: 10, wind: 28 })).toBe("windy")
    expect(classify({ code: 95, high: 63, precip: 90, wind: 10 })).toBe("stormy")
  })

  it("only reports dates the provider returned (no invented forecasts)", () => {
    const days = parseForecast({
      daily: {
        time: ["2026-11-28", "2026-11-29"],
        weather_code: [61, 0],
        temperature_2m_max: [58.4, 66.1],
        temperature_2m_min: [50, 51],
        precipitation_probability_max: [80, null],
        wind_speed_10m_max: [12, 5],
      },
    })
    const state = { status: "ready" as const, days, fetchedAt: 0 }
    expect(forecastFor(state, "2026-11-28")?.kind).toBe("rainy")
    expect(forecastFor(state, "2026-11-29")?.precip).toBeNull()
    expect(forecastFor(state, "2026-12-26")).toBeUndefined()
    expect(forecastFor({ status: "error", message: "x" }, "2026-11-28")).toBeUndefined()
  })
})

describe("planning around messy plans", () => {
  it("still suggests events when existing stops overlap each other", () => {
    const dateISO = weekendDates[0]
    const sameDay = events.filter((e) => e.dateISO === dateISO)
    const [a, b] = sameDay.filter((e) => parseClock(e.time) < 10 * 60).slice(0, 2)
    const existing = [resolve({ kind: "event", id: a.id })!, resolve({ kind: "event", id: b.id })!]
    expect(recommendDay({ dateISO, vibe: "artsy", existing, pool: events }).length).toBeGreaterThan(0)
  })
})

describe("vibes under real-world weather", () => {
  it("themed vibes stay distinct on rainy days", () => {
    for (const dateISO of weekendDates) {
      const themed = VIBES.slice(0, 5).map((v) =>
        recommendDay({ dateISO, vibe: v.id, weather: rainy, pool: events })
          .map((s) => s.event.id)
          .sort()
          .join(),
      )
      expect(new Set(themed).size, dateISO).toBe(5)
    }
  })
  it("light drizzle isn't treated as a washout", () => {
    expect(classify({ code: 51, high: 66, precip: 29, wind: 10 })).toBe("cloudy")
    expect(classify({ code: 53, high: 64, precip: 77, wind: 10 })).toBe("rainy")
  })
})

describe("phase 6 personalization", () => {
  const dateISO = weekendDates[0]
  it("respects the availability window", () => {
    for (const w of ["morning", "afternoon", "evening"] as const) {
      const recs = recommendDay({ dateISO, vibe: "surprise", window: w, pool: events })
      const { from, to } = { morning: [420, 780], afternoon: [690, 1110], evening: [990, 1380] }[w].reduce(
        (acc, v, i) => (i ? { ...acc, to: v } : { ...acc, from: v }),
        { from: 0, to: 0 },
      )
      for (const r of recs) {
        const s = parseClock(r.event.time)
        expect(s).toBeGreaterThanOrEqual(from)
        expect(s + r.event.durationMins).toBeLessThanOrEqual(to)
      }
    }
  })
  it("respects the budget cap", () => {
    for (const v of VIBES) {
      const recs = recommendDay({ dateISO, vibe: v.id, maxPriceLevel: 0, pool: events })
      expect(recs.every((r) => r.event.priceLevel === 0)).toBe(true)
    }
  })
  it("boosts the user's interests", () => {
    const base = recommendDay({ dateISO, vibe: "surprise", pool: events, seed: 4 })
    const art = recommendDay({ dateISO, vibe: "surprise", pool: events, seed: 4, interests: ["Art"] })
    const count = (l: typeof base) => l.filter((s) => s.event.category === "Art").length
    expect(count(art)).toBeGreaterThanOrEqual(count(base))
    expect(art.some((s) => s.reason === "Matches your interests")).toBe(true)
  })
})
