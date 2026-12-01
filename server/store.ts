/**
 * Tiny JSON document store behind the API.
 *
 * - Production: Upstash Redis / Vercel KV over REST
 *   (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, or KV_REST_API_URL + KV_REST_API_TOKEN).
 * - Local dev: a gitignored JSON file (.data/dev-store.json).
 * - Tests: in-memory.
 * Without any of these in production, requests fail with 503 "not configured".
 */
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

export interface Store {
  get<T>(key: string): Promise<T | null>
  set<T>(key: string, value: T): Promise<void>
}

export class NotConfiguredError extends Error {
  constructor(what: string) {
    super(`${what} is not configured`)
  }
}

export function memoryStore(): Store {
  const m = new Map<string, string>()
  return {
    async get(key) {
      const v = m.get(key)
      return v ? JSON.parse(v) : null
    },
    async set(key, value) {
      m.set(key, JSON.stringify(value))
    },
  }
}

function fileStore(file: string): Store {
  let queue = Promise.resolve()
  const load = async (): Promise<Record<string, unknown>> => {
    try {
      return JSON.parse(await readFile(file, "utf8"))
    } catch {
      return {}
    }
  }
  return {
    async get(key) {
      return ((await load())[key] as never) ?? null
    },
    set(key, value) {
      // serialise writes so concurrent requests don't clobber each other
      queue = queue.then(async () => {
        const all = await load()
        all[key] = value
        await mkdir(path.dirname(file), { recursive: true })
        await writeFile(file, JSON.stringify(all, null, 2))
      })
      return queue
    },
  }
}

function redisStore(url: string, token: string): Store {
  const call = async (cmd: unknown[]) => {
    const r = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmd),
    })
    if (!r.ok) throw new Error(`Store error ${r.status}`)
    return (await r.json()) as { result: unknown }
  }
  return {
    async get(key) {
      const { result } = await call(["GET", `sf:${key}`])
      return typeof result === "string" ? JSON.parse(result) : null
    },
    async set(key, value) {
      await call(["SET", `sf:${key}`, JSON.stringify(value)])
    },
  }
}

let cached: Store | null = null

export function getStore(env: NodeJS.ProcessEnv = process.env): Store {
  if (cached) return cached
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN
  if (url && token) return (cached = redisStore(url, token))
  if (env.NODE_ENV !== "production" || env.SF_DEV_STORE === "file")
    return (cached = fileStore(path.resolve(env.SF_DEV_STORE_PATH || ".data/dev-store.json")))
  throw new NotConfiguredError("Storage (UPSTASH_REDIS_REST_URL / KV_REST_API_URL)")
}

/** For tests. */
export const setStore = (s: Store | null) => {
  cached = s
}
