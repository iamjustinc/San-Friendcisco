import { describe, expect, it } from "vitest"
import { events } from "@/data/events"
import { overlappingKeys, resolve, type Stop } from "@/lib/plan"
import { applyChanges, getChange, normalizePlan } from "@/lib/eventChanges"

const custom = (key: string, time: string, durationMins: number) =>
  resolve({ kind: "custom", key, title: key, time, durationMins }) as Stop

describe("Time conflict (SCRUM-15)", () => {
  it("flags every stop in an overlap, not back-to-back ones", () => {
    const a = custom("A", "10:00 AM", 60) // 10–11
    const b = custom("B", "11:00 AM", 60) // 11–12, back-to-back with A
    expect(overlappingKeys([a, b]).size).toBe(0)
    const c = custom("C", "11:30 AM", 60) // overlaps B
    const m = overlappingKeys([a, b, c])
    expect([...m.keys()].sort()).toEqual(["B", "C"])
  })
  it("keeps warnings when a third stop still overlaps after one is removed", () => {
    const a = custom("A", "1:00 PM", 120) // 1–3
    const b = custom("B", "2:00 PM", 60) // 2–3
    const c = custom("C", "2:30 PM", 60) // 2:30–3:30
    expect([...overlappingKeys([a, b, c]).keys()].sort()).toEqual(["A", "B", "C"])
    expect([...overlappingKeys([a, c]).keys()].sort()).toEqual(["A", "C"]) // B removed
    expect(overlappingKeys([a]).size).toBe(0)
  })
})

describe("Schedule changes in the itinerary", () => {
  it("applies a change, labels it, moves the plan item to the new day, and can revert", () => {
    const e = events[0]
    const orig = { dateISO: e.dateISO, time: e.time, durationMins: e.durationMins }
    const nextDay = new Date(`${e.dateISO}T12:00`)
    nextDay.setDate(nextDay.getDate() + 1)
    const iso = `${nextDay.getFullYear()}-${String(nextDay.getMonth() + 1).padStart(2, "0")}-${String(nextDay.getDate()).padStart(2, "0")}`
    const override = { eventId: e.id, title: e.title, dateISO: iso, time: "9:15 PM", durationMins: 45, previous: orig, version: 1, changedAt: new Date().toISOString() }
    expect(applyChanges({ [e.id]: override })).toBe(true)
    expect(e).toMatchObject({ dateISO: iso, time: "9:15 PM", durationMins: 45 })
    expect(getChange(e.id)?.previous.time).toBe(orig.time)
    const plan = normalizePlan({ [orig.dateISO]: [{ kind: "event", id: e.id }, { kind: "custom", key: "k", title: "Nap", time: "1:00 PM", durationMins: 30 }] })
    expect(plan[iso]).toEqual([{ kind: "event", id: e.id }])
    expect(plan[orig.dateISO]).toHaveLength(1)
    applyChanges({})
    expect(e).toMatchObject(orig)
    expect(getChange(e.id)).toBeUndefined()
  })
})
