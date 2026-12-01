import { beforeEach, describe, expect, it } from "vitest"
import { handleApi } from "./router.js"
import { memoryStore, type Store } from "./store.js"

const env = { NODE_ENV: "test", SESSION_SECRET: "x".repeat(32), STAFF_ACCESS_CODE: "staff-test", PLANNER_ACCESS_CODE: "planner-test" } as NodeJS.ProcessEnv
let store: Store
const call = (method: string, path: string, body?: unknown, cookie?: string) =>
  handleApi({ method, path, headers: { "content-type": "application/json", cookie }, body: body ?? null }, env, store)
const login = async (code: string) => {
  const r = await call("POST", "/api/session", { code })
  return r.headers?.["Set-Cookie"]?.split(";")[0]
}
const future = (mins: number) => new Date(Date.now() + mins * 60_000).toISOString()

beforeEach(() => {
  store = memoryStore()
})

describe("City Bulletin API (SCRUM-10)", () => {
  it("only staff can publish or remove; anyone can read", async () => {
    expect((await call("POST", "/api/notices", { notices: [] })).status).toBe(401)
    const planner = await login("planner-test")
    expect((await call("POST", "/api/notices", { notices: [{ title: "Hi there", message: "Hello city", severity: "community" }] }, planner)).status).toBe(403)
    expect((await call("POST", "/api/notices/remove", { ids: ["x"] }, planner)).status).toBe(403)
    expect((await call("POST", "/api/notices", { notices: [] }, "sf_session=forged.sig")).status).toBe(401)
    expect((await call("POST", "/api/session", { code: "wrong" })).status).toBe(401)
    expect((await call("GET", "/api/notices")).status).toBe(200)
  })

  it("validates the whole batch and reports every bad row; saves nothing on error", async () => {
    const staff = await login("staff-test")
    const r = await call("POST", "/api/notices", {
      notices: [
        { title: "Good notice", message: "All fine here", severity: "advisory" },
        { title: "x", message: "", severity: "loud", expiresAt: "2000-01-01T00:00" },
        { title: "Also fine", message: "Totally okay", severity: "community", expiresAt: "nope" },
      ],
    }, staff)
    expect(r.status).toBe(422)
    const errs = (r.body as { errors: { row: number; field: string }[] }).errors
    expect(errs.filter((e) => e.row === 2).map((e) => e.field).sort()).toEqual(["expiresAt", "message", "severity", "title"])
    expect(errs.filter((e) => e.row === 3).map((e) => e.field)).toEqual(["expiresAt"])
    expect(errs.some((e) => e.row === 1)).toBe(false)
    expect(((await call("GET", "/api/notices")).body as { notices: unknown[] }).notices).toHaveLength(0)
  })

  it("publishes several at once, sorts by severity then newest, hides expired, removes several at once", async () => {
    const staff = await login("staff-test")
    await call("POST", "/api/notices", { notices: [{ title: "Old urgent", message: "first urgent", severity: "urgent" }, { title: "Cafe opens", message: "fresh pastries", severity: "community" }] }, staff)
    await new Promise((r) => setTimeout(r, 5))
    const r2 = await call("POST", "/api/notices", { notices: [
      { title: "New urgent", message: "second urgent", severity: "urgent" },
      { title: "Road closed", message: "detour via Mission", severity: "advisory" },
      { title: "Soon gone", message: "expires quickly", severity: "urgent", expiresAt: future(0.02) },
    ] }, staff)
    expect(r2.status).toBe(201)
    let list = ((await call("GET", "/api/notices")).body as { notices: { title: string; id: string }[] }).notices
    expect(list.map((n) => n.title)).toEqual(["Soon gone", "New urgent", "Old urgent", "Road closed", "Cafe opens"])
    await new Promise((r) => setTimeout(r, 1300))
    list = ((await call("GET", "/api/notices")).body as { notices: { title: string; id: string }[] }).notices
    expect(list[0].title).toBe("New urgent") // expired notice drops; next urgent becomes top
    const ids = list.filter((n) => n.title.includes("urgent")).map((n) => n.id)
    expect(((await call("POST", "/api/notices/remove", { ids }, staff)).body as { removed: number }).removed).toBe(2)
    const after = ((await call("GET", "/api/notices")).body as { notices: { title: string }[] }).notices
    expect(after.map((n) => n.title)).toEqual(["Road closed", "Cafe opens"])
  })

  it("refuses demo notices in production", async () => {
    const prodEnv = { ...env, NODE_ENV: "production" } as NodeJS.ProcessEnv
    const cookie = (await handleApi({ method: "POST", path: "/api/session", headers: { "content-type": "application/json" }, body: { code: "staff-test" } }, prodEnv, store)).headers?.["Set-Cookie"]?.split(";")[0]
    const r = await handleApi({ method: "POST", path: "/api/notices/demo", headers: { "content-type": "application/json", cookie }, body: {} }, prodEnv, store)
    expect(r.status).toBe(403)
  })
})

describe("Reschedule + email (SCRUM-15)", () => {
  const body = (requestId: string, time = "4:00 PM") => ({
    requestId,
    title: "Sunset Picnic",
    current: { dateISO: "2026-12-05", time: "3:00 PM", durationMins: 150 },
    next: { dateISO: "2026-12-06", time, durationMins: 120 },
  })

  it("only planners can reschedule", async () => {
    expect((await call("POST", "/api/events/1/schedule", body("req-00000001"))).status).toBe(401)
    const staff = await login("staff-test")
    expect((await call("POST", "/api/events/1/schedule", body("req-00000001"), staff)).status).toBe(403)
  })

  it("saves the change, emails each affected user once, and a retry sends nothing new", async () => {
    await call("PUT", "/api/itinerary", { deviceId: "device-aaaa1111", email: "Ana@Example.com", eventIds: [1, 2] })
    await call("PUT", "/api/itinerary", { deviceId: "device-bbbb2222", email: "ben@example.com", eventIds: [1] })
    await call("PUT", "/api/itinerary", { deviceId: "device-cccc3333", email: "ana@example.com", eventIds: [1] }) // same person, 2nd device
    await call("PUT", "/api/itinerary", { deviceId: "device-dddd4444", email: null, eventIds: [1] }) // no email
    await call("PUT", "/api/itinerary", { deviceId: "device-eeee5555", email: "cat@example.com", eventIds: [2] }) // not affected
    const planner = await login("planner-test")
    const r = await call("POST", "/api/events/1/schedule", body("req-00000002"), planner)
    expect(r.status).toBe(200)
    const res = r.body as { emailed: number; override: { previous: { time: string }; time: string; dateISO: string; version: number } }
    expect(res.emailed).toBe(2)
    expect(res.override.previous.time).toBe("3:00 PM")
    expect(res.override).toMatchObject({ time: "4:00 PM", dateISO: "2026-12-06", version: 1 })
    const outbox = ((await call("GET", "/api/outbox", undefined, planner)).body as { outbox: { to: string; text: string }[] }).outbox
    expect(outbox.map((m) => m.to).sort()).toEqual(["ana@example.com", "ben@example.com"])
    expect(outbox[0].text).toMatch(/Was: Sat, Dec 5 · 3:00 PM/)
    expect(outbox[0].text).toMatch(/Now: Sun, Dec 6 · 4:00 PM/)
    // retry the same request → no new change, no new emails
    const again = await call("POST", "/api/events/1/schedule", body("req-00000002"), planner)
    expect((again.body as { override: { version: number } }).override.version).toBe(1)
    expect(((await call("GET", "/api/outbox", undefined, planner)).body as { outbox: unknown[] }).outbox).toHaveLength(2)
    // a second, different change chains old → new and notifies again
    const second = await call("POST", "/api/events/1/schedule", body("req-00000003", "5:00 PM"), planner)
    expect((second.body as { override: { previous: { time: string; dateISO: string }; version: number } }).override).toMatchObject({ version: 2, previous: { time: "4:00 PM", dateISO: "2026-12-06" } })
    expect(((await call("GET", "/api/outbox", undefined, planner)).body as { outbox: unknown[] }).outbox).toHaveLength(4)
    const changes = ((await call("GET", "/api/events/changes")).body as { changes: Record<string, { time: string }> }).changes
    expect(changes["1"].time).toBe("5:00 PM")
  })

  it("rejects invalid schedules and no-op changes without emailing", async () => {
    const planner = await login("planner-test")
    expect((await call("POST", "/api/events/1/schedule", { ...body("req-00000004"), next: { dateISO: "2026-13-40", time: "25:00", durationMins: 5 } }, planner)).status).toBe(400)
    expect((await call("POST", "/api/events/1/schedule", { ...body("req-00000005"), next: body("x").current }, planner)).status).toBe(400)
    expect(((await call("GET", "/api/events/changes")).body as { changes: object }).changes).toEqual({})
  })

  it("validates itinerary sync input", async () => {
    expect((await call("PUT", "/api/itinerary", { deviceId: "short", eventIds: [] })).status).toBe(400)
    expect((await call("PUT", "/api/itinerary", { deviceId: "device-ffff6666", email: "not-an-email", eventIds: [] })).status).toBe(400)
  })
})
