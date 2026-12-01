/**
 * Email delivery. Uses Resend (https://resend.com) when RESEND_API_KEY and
 * MAIL_FROM are set; otherwise messages go to a sandbox outbox in the store so
 * flows can be verified without sending real email.
 */
import type { Store } from "./store.js"

export type Mail = { to: string; subject: string; text: string; html: string; idempotencyKey: string }
export type Sent = { to: string; subject: string; text: string; provider: "resend" | "sandbox"; id: string; at: string }

export const OUTBOX_KEY = "outbox"

export async function sendMail(mail: Mail, store: Store, env: NodeJS.ProcessEnv): Promise<Sent> {
  const at = new Date().toISOString()
  if (env.RESEND_API_KEY && env.MAIL_FROM) {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": mail.idempotencyKey,
      },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html }),
    })
    if (!r.ok) throw new Error(`Email provider responded ${r.status}`)
    const { id } = (await r.json()) as { id: string }
    return { to: mail.to, subject: mail.subject, text: mail.text, provider: "resend", id, at }
  }
  const sent: Sent = { to: mail.to, subject: mail.subject, text: mail.text, provider: "sandbox", id: `sandbox-${mail.idempotencyKey}`, at }
  const outbox = (await store.get<Sent[]>(OUTBOX_KEY)) ?? []
  outbox.unshift(sent)
  await store.set(OUTBOX_KEY, outbox.slice(0, 200))
  return sent
}

export const mailMode = (env: NodeJS.ProcessEnv) => (env.RESEND_API_KEY && env.MAIL_FROM ? "resend" : "sandbox")
