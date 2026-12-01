/** Serves /api/* from the shared router inside the Vite dev/preview server. */
import type { Plugin, ViteDevServer } from "vite"
import { loadEnv } from "vite"

export function apiPlugin(): Plugin {
  return {
    name: "san-friendcisco-api",
    configureServer(server: ViteDevServer) {
      // expose non-VITE_ env (access codes, secrets) to server code only
      Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ""))
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api/")) return next()
        try {
          const chunks: Buffer[] = []
          for await (const c of req) chunks.push(c as Buffer)
          const raw = Buffer.concat(chunks).toString()
          let body: unknown = null
          if (raw) {
            try {
              body = JSON.parse(raw)
            } catch {
              body = null
            }
          }
          const { handleApi } = await server.ssrLoadModule("/server/router.ts")
          const out = await handleApi({ method: req.method ?? "GET", path: new URL(req.url, "http://x").pathname, headers: req.headers, body })
          res.statusCode = out.status
          res.setHeader("Content-Type", "application/json")
          for (const [k, v] of Object.entries(out.headers ?? {})) res.setHeader(k, v as string)
          res.end(JSON.stringify(out.body))
        } catch (e) {
          next(e)
        }
      })
    },
  }
}
