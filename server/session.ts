/**
 * Role sessions for city staff and event planners.
 * Access codes live in env (STAFF_ACCESS_CODE, PLANNER_ACCESS_CODE); a
 * successful sign-in sets an HttpOnly cookie signed with SESSION_SECRET.
 * Every privileged endpoint checks the role server-side.
 */
import { createHmac, timingSafeEqual } from "node:crypto"
import { NotConfiguredError } from "./store.js"

export type Role = "staff" | "planner"
const COOKIE = "sf_session"
const TTL_MS = 8 * 60 * 60 * 1000

const secret = (env: NodeJS.ProcessEnv) => {
  const s = env.SESSION_SECRET
  if (!s || s.length < 16) throw new NotConfiguredError("SESSION_SECRET (16+ chars)")
  return s
}
const sign = (data: string, env: NodeJS.ProcessEnv) =>
  createHmac("sha256", secret(env)).update(data).digest("base64url")

const same = (a: string, b: string) => {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

/** Which role (if any) an access code grants. */
export function roleForCode(code: unknown, env: NodeJS.ProcessEnv): Role | null {
  if (typeof code !== "string" || !code) return null
  if (env.STAFF_ACCESS_CODE && same(code, env.STAFF_ACCESS_CODE)) return "staff"
  if (env.PLANNER_ACCESS_CODE && same(code, env.PLANNER_ACCESS_CODE)) return "planner"
  return null
}

export function issueCookie(role: Role, env: NodeJS.ProcessEnv, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ role, exp: now + TTL_MS })).toString("base64url")
  const value = `${payload}.${sign(payload, env)}`
  const secure = env.NODE_ENV === "production" ? "; Secure" : ""
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${TTL_MS / 1000}${secure}`
}

export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`

export function readRole(cookieHeader: string | undefined, env: NodeJS.ProcessEnv, now = Date.now()): Role | null {
  const raw = cookieHeader
    ?.split(/;\s*/)
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1)
  if (!raw) return null
  const [payload, sig] = raw.split(".")
  if (!payload || !sig) return null
  try {
    if (!same(sig, sign(payload, env))) return null
    const { role, exp } = JSON.parse(Buffer.from(payload, "base64url").toString())
    if (typeof exp !== "number" || exp < now) return null
    return role === "staff" || role === "planner" ? role : null
  } catch {
    return null
  }
}
