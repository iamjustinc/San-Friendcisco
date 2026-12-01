// Vercel Node function: every /api/* request goes through the shared router.
import type { IncomingMessage, ServerResponse } from "node:http"
import { handleApi } from "../server/router.js"

type VercelReq = IncomingMessage & { body?: unknown }

export default async function handler(req: VercelReq, res: ServerResponse) {
  const url = new URL(req.url ?? "/", "http://localhost")
  const out = await handleApi({
    method: req.method ?? "GET",
    path: url.pathname,
    headers: req.headers as Record<string, string | undefined>,
    body: req.body ?? null,
  })
  res.statusCode = out.status
  res.setHeader("Content-Type", "application/json")
  for (const [k, v] of Object.entries(out.headers ?? {})) res.setHeader(k, v)
  res.end(JSON.stringify(out.body))
}
