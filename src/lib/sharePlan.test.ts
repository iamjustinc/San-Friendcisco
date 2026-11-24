import { describe, expect, it } from "vitest"
import { events } from "@/data/events"
import { decodePlan, encodePlan, mergeShared } from "@/lib/sharePlan"

const ev = events.find((e) => e.dateISO >= "2000-01-01")!
const days = {
  [ev.dateISO]: [
    { kind: "event" as const, id: ev.id },
    { kind: "custom" as const, key: "c1", title: "Café ☕ with Jamie", time: "2:30 PM", durationMins: 60 },
  ],
}

const b64 = (o: unknown) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o))))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")

describe("shared plan links", () => {
  it("round-trips events, custom stops, unicode and the sender name", () => {
    const decoded = decodePlan(encodePlan(days, "Maya"))!
    expect(decoded.from).toBe("Maya")
    expect(decoded.days[ev.dateISO].map((i) => (i.kind === "event" ? i.id : i.title))).toEqual([ev.id, "Café ☕ with Jamie"])
  })

  it("rejects garbage and malformed payloads", () => {
    expect(decodePlan(null)).toBeNull()
    expect(decodePlan("not-base64!!")).toBeNull()
    expect(decodePlan(b64({ v: 2, d: {} }))).toBeNull()
    expect(decodePlan(b64({ v: 1, d: [] }))).toBeNull()
    expect(decodePlan("A".repeat(5000))).toBeNull()
  })

  it("drops unknown events, wrong dates, bad times and oversize text", () => {
    const evil = b64({
      v: 1,
      f: "<script>alert(1)</script>".repeat(5),
      d: {
        [ev.dateISO]: [999999, ev.id, ["x".repeat(500), "2:30 PM", 60], ["Nap", "25:99 PM", 60], ["Nap", "1:00 PM", 99999]],
        "../etc": [ev.id],
        "2020-01-01": [ev.id],
      },
    })
    const p = decodePlan(evil)!
    expect(Object.keys(p.days)).toEqual([ev.dateISO])
    const items = p.days[ev.dateISO]
    expect(items.filter((i) => i.kind === "event").map((i) => (i as { id: number }).id)).toEqual([ev.id])
    const custom = items.filter((i) => i.kind === "custom") as { title: string }[]
    expect(custom).toHaveLength(1)
    expect(custom[0].title.length).toBeLessThanOrEqual(60)
    expect(p.from!.length).toBeLessThanOrEqual(30)
  })

  it("merges without duplicates and replaces only on request", () => {
    const mine = { [ev.dateISO]: [{ kind: "event" as const, id: ev.id }] }
    const add = mergeShared(mine, decodePlan(encodePlan(days))!.days, "add")
    expect(add.added).toBe(1) // event already there; custom stop added
    expect(add.plan[ev.dateISO]).toHaveLength(2)
    const again = mergeShared(add.plan, decodePlan(encodePlan(days))!.days, "add")
    expect(again.added).toBe(0)
    const rep = mergeShared({ [ev.dateISO]: [{ kind: "custom" as const, key: "z", title: "Mine", time: "9:00 AM", durationMins: 30 }] }, decodePlan(encodePlan(days))!.days, "replace")
    expect(rep.plan[ev.dateISO].some((i) => i.kind === "custom" && i.title === "Mine")).toBe(false)
  })
})
