/**
 * HTTP router for /api/*, shared by Vercel functions (api/[...route].ts) and
 * the Vite dev server. Privileged routes check the signed role cookie.
 *
 *   GET    /api/session                 → { role }
 *   POST   /api/session  {code}         → sign in as staff / planner
 *   DELETE /api/session                 → sign out
 *   GET    /api/notices                 → active notices, severity → newest
 *   POST   /api/notices  {notices:[…]}  → staff: batch create (whole batch validated)
 *   POST   /api/notices/remove {ids:[…]}→ staff: batch remove
 *   POST   /api/notices/demo            → staff, non-production: load fictional demo notices
 *   GET    /api/events/changes          → schedule overrides { [eventId]: Override }
 *   POST   /api/events/:id/schedule     → planner: reschedule + notify affected users
 *   PUT    /api/itinerary {deviceId,email,eventIds} → sync a user's saved itinerary
 *   GET    /api/outbox                  → staff/planner: sandbox emails (when no provider)
 */
import { randomUUID } from "node:crypto"
import { mailMode, OUTBOX_KEY, type Sent } from "./mailer.js"
import { DEMO_NOTICES, isActive, NOTICE_KEY, type Notice, sortNotices, validateBatch } from "./notices.js"
import { BadRequest, OVERRIDES_KEY, type Override, reschedule, saveSubscription } from "./schedule.js"
import { clearCookie, issueCookie, readRole, type Role, roleForCode } from "./session.js"
import { getStore, NotConfiguredError, type Store } from "./store.js"

export type ApiRequest = { method: string; path: string; headers: Record<string, string | undefined>; body: unknown }
export type ApiResponse = { status: number; body: unknown; headers?: Record<string, string> }

const json = (status: number, body: unknown, headers?: Record<string, string>): ApiResponse => ({ status, body, headers })

export async function handleApi(req: ApiRequest, env: NodeJS.ProcessEnv = process.env, storeOverride?: Store): Promise<ApiResponse> {
  try {
    const path = req.path.replace(/^\/api/, "").replace(/\/+$/, "") || "/"
    const method = req.method.toUpperCase()
    const role = () => readRole(req.headers.cookie, env)
    const need = (...roles: Role[]) => {
      const r = role()
      if (!r) return json(401, { error: "Please sign in with a staff or planner access code." })
      if (!roles.includes(r)) return json(403, { error: "Your role can't do that." })
      return null
    }
    const store = () => storeOverride ?? getStore(env)
    // Basic CSRF guard for cookie-authenticated writes: same-origin JSON only
    if (method !== "GET" && !String(req.headers["content-type"] ?? "").includes("application/json") && path !== "/session")
      return json(415, { error: "Send JSON" })

    if (path === "/session") {
      if (method === "GET") return json(200, { role: role(), mail: mailMode(env) })
      if (method === "DELETE") return json(200, { role: null }, { "Set-Cookie": clearCookie() })
      if (method === "POST") {
        const r = roleForCode((req.body as { code?: unknown })?.code, env)
        if (!r) return json(401, { error: "That access code didn't match." })
        return json(200, { role: r }, { "Set-Cookie": issueCookie(r, env) })
      }
    }

    if (path === "/notices" && method === "GET") {
      const all = (await store().get<Notice[]>(NOTICE_KEY)) ?? []
      const now = new Date()
      return json(200, { notices: sortNotices(all.filter((n) => isActive(n, now))), now: now.toISOString() }, { "Cache-Control": "no-store" })
    }
    if (path === "/notices" && method === "POST") {
      const denied = need("staff")
      if (denied) return denied
      const v = validateBatch((req.body as { notices?: unknown })?.notices)
      if (!v.ok) return json(422, { error: "Some rows need a fix before anything is published.", errors: v.errors })
      const s = store()
      const all = (await s.get<Notice[]>(NOTICE_KEY)) ?? []
      const base = Date.now()
      const created = v.rows.map((r, i) => ({ ...r, id: randomUUID(), createdAt: new Date(base + i).toISOString() }))
      await s.set(NOTICE_KEY, [...all, ...created])
      return json(201, { created })
    }
    if (path === "/notices/remove" && method === "POST") {
      const denied = need("staff")
      if (denied) return denied
      const ids = (req.body as { ids?: unknown })?.ids
      if (!Array.isArray(ids) || !ids.length || !ids.every((x) => typeof x === "string"))
        return json(400, { error: "Select at least one notice to remove." })
      const s = store()
      const all = (await s.get<Notice[]>(NOTICE_KEY)) ?? []
      const keep = all.filter((n) => !ids.includes(n.id))
      await s.set(NOTICE_KEY, keep)
      return json(200, { removed: all.length - keep.length })
    }
    if (path === "/notices/demo" && method === "POST") {
      const denied = need("staff")
      if (denied) return denied
      if (env.NODE_ENV === "production" && env.ALLOW_DEMO_NOTICES !== "true")
        return json(403, { error: "Demo notices are disabled in production." })
      const s = store()
      const all = (await s.get<Notice[]>(NOTICE_KEY)) ?? []
      const base = Date.now()
      const created = DEMO_NOTICES.map((r, i) => ({ ...r, id: randomUUID(), createdAt: new Date(base + i).toISOString() }))
      await s.set(NOTICE_KEY, [...all, ...created])
      return json(201, { created })
    }

    if (path === "/events/changes" && method === "GET") {
      return json(200, { changes: (await store().get<Record<string, Override>>(OVERRIDES_KEY)) ?? {} }, { "Cache-Control": "no-store" })
    }
    const m = path.match(/^\/events\/(\d+)\/schedule$/)
    if (m && method === "POST") {
      const denied = need("planner")
      if (denied) return denied
      const result = await reschedule(store(), env, Number(m[1]), req.body)
      return json(result.failed.length ? 502 : 200, result)
    }

    if (path === "/itinerary" && method === "PUT") {
      return json(200, await saveSubscription(store(), req.body))
    }

    if (path === "/outbox" && method === "GET") {
      const denied = need("staff", "planner")
      if (denied) return denied
      return json(200, { mode: mailMode(env), outbox: (await store().get<Sent[]>(OUTBOX_KEY)) ?? [] })
    }

    return json(404, { error: "Not found" })
  } catch (e) {
    if (e instanceof BadRequest) return json(400, { error: e.message })
    if (e instanceof NotConfiguredError) return json(503, { error: e.message, notConfigured: true })
    console.error("[api]", e)
    return json(500, { error: "Something went wrong on our side." })
  }
}
