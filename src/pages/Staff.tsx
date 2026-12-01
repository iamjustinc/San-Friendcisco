import { useCallback, useEffect, useMemo, useState } from "react"
import { Mascot } from "@/components/Mascot"
import { SeverityBadge } from "@/components/CityBulletin"
import { upcomingEvents } from "@/data/events"
import { formatShortDate, fromISODate } from "@/lib/dates"
import { getChange } from "@/lib/eventChanges"
import { clockFromInput, inputFromClock } from "@/lib/plan"
import { ApiError, type Notice, type RescheduleResult, type Role, type RowError, announce, api, useNotices } from "@/lib/api"
import { formatDuration } from "@/lib/time"

type Severity = Notice["severity"]
type Row = { key: number; title: string; message: string; severity: Severity; expires: string }
const blankRow = (key: number): Row => ({ key, title: "", message: "", severity: "advisory", expires: "" })

/** Staff & planner tools: City Bulletin (staff) and event schedule changes (planner). */
export function Staff({ notify }: { notify: (m: string) => void }) {
  const [role, setRole] = useState<Role | null | undefined>(undefined)
  const [mail, setMail] = useState<"resend" | "sandbox">("sandbox")
  const [code, setCode] = useState("")
  const [err, setErr] = useState("")

  useEffect(() => {
    api<{ role: Role | null; mail: "resend" | "sandbox" }>("/session")
      .then((s) => {
        setRole(s.role)
        setMail(s.mail)
      })
      .catch((e: ApiError) => {
        setRole(null)
        setErr(e.notConfigured ? "Staff tools aren't configured on this server yet." : e.message)
      })
  }, [])

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr("")
    try {
      const s = await api<{ role: Role }>("/session", { method: "POST", body: { code } })
      setRole(s.role)
      setCode("")
      notify(s.role === "staff" ? "Welcome, city staff ★" : "Welcome, event planner ✦")
    } catch (e) {
      setErr((e as Error).message)
    }
  }
  const signOut = async () => {
    await api("/session", { method: "DELETE" }).catch(() => {})
    setRole(null)
  }

  return (
    <main className="page staff-page">
      <section className="staff-hero">
        <div>
          <span className="eyebrow">CITY HALL · STAFF ONLY</span>
          <h1>
            {role === "staff" ? "City Bulletin desk" : role === "planner" ? "Event schedule desk" : "Staff sign-in"} <em>✦</em>
          </h1>
          <p>
            {role === "staff"
              ? "Post neighborhood notices and take down old ones."
              : role === "planner"
                ? "Move an event and we'll email everyone who has it in their weekend."
                : "City staff manage the bulletin. Event planners manage schedules."}
          </p>
        </div>
        {role && (
          <div className="staff-who">
            <span className={`role-chip role-${role}`}>{role === "staff" ? "★ City staff" : "✦ Event planner"}</span>
            <button className="btn btn-ghost" onClick={signOut}>
              Sign out
            </button>
          </div>
        )}
      </section>

      {role === undefined ? (
        <p className="staff-loading">Checking your badge…</p>
      ) : role === null ? (
        <form className="staff-login" onSubmit={signIn}>
          <Mascot state="think" mood="curious" scale={3} />
          <label>
            Access code
            <input type="password" autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} required />
          </label>
          <button className="btn btn-primary" type="submit">
            Sign in
          </button>
          {err && (
            <p className="form-error" role="alert">
              {err}
            </p>
          )}
          <small>Regular visitors don't need this—everything else in San Friendcisco is open to all.</small>
        </form>
      ) : role === "staff" ? (
        <BulletinManager notify={notify} />
      ) : (
        <ScheduleDesk notify={notify} mail={mail} />
      )}
    </main>
  )
}

/* ── City Bulletin manager (staff) ─────────────────────────── */
function BulletinManager({ notify }: { notify: (m: string) => void }) {
  const [rows, setRows] = useState<Row[]>([blankRow(1)])
  const [errors, setErrors] = useState<RowError[]>([])
  const [banner, setBanner] = useState("")
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [confirm, setConfirm] = useState(false)
  const { notices, reload } = useNotices(15_000, false)

  const fieldErr = (row: number, field: RowError["field"]) => errors.find((e) => e.row === row && e.field === field)?.message
  const update = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))

  const publish = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setBanner("")
    try {
      const body = rows.map((r) => ({
        title: r.title,
        message: r.message,
        severity: r.severity,
        expiresAt: r.expires ? new Date(r.expires).toISOString() : null,
      }))
      const res = await api<{ created: Notice[] }>("/notices", { method: "POST", body: { notices: body } })
      setRows([blankRow(Date.now())])
      setErrors([])
      announce("notices")
      reload()
      notify(`Published ${res.created.length} ${res.created.length === 1 ? "notice" : "notices"} ★`)
    } catch (e) {
      const ae = e as ApiError
      setErrors((ae.body?.errors as RowError[]) ?? [])
      setBanner(ae.message)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      const { removed } = await api<{ removed: number }>("/notices/remove", { method: "POST", body: { ids: selected } })
      setSelected([])
      setConfirm(false)
      announce("notices")
      reload()
      notify(`Removed ${removed} ${removed === 1 ? "notice" : "notices"}`)
    } catch (e) {
      notify((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const loadDemo = async () => {
    try {
      await api("/notices/demo", { method: "POST", body: {} })
      announce("notices")
      reload()
      notify("Loaded fictional demo notices")
    } catch (e) {
      notify((e as Error).message)
    }
  }

  const list = notices ?? []
  const allOn = list.length > 0 && selected.length === list.length

  return (
    <div className="staff-grid">
      <form className="staff-card" onSubmit={publish} noValidate>
        <div className="staff-card-head">
          <h2>New notices</h2>
          <small>Every row is checked before anything is published.</small>
        </div>
        {banner && (
          <p className="form-error" role="alert">
            {banner}
          </p>
        )}
        <ol className="notice-rows">
          {rows.map((r, i) => {
            const n = i + 1
            const bad = errors.some((e) => e.row === n)
            return (
              <li key={r.key} className={`notice-row${bad ? " has-error" : ""}`}>
                <div className="notice-row-head">
                  <b>Notice {n}</b>
                  {bad && <span className="row-flag">Needs a fix</span>}
                  {rows.length > 1 && (
                    <button type="button" className="vp-link" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
                      Remove row
                    </button>
                  )}
                </div>
                <label>
                  Title
                  <input value={r.title} maxLength={80} aria-invalid={!!fieldErr(n, "title")} onChange={(e) => update(r.key, { title: e.target.value })} placeholder="New café opens on Clement" />
                  {fieldErr(n, "title") && <em className="field-error">{fieldErr(n, "title")}</em>}
                </label>
                <label>
                  Message
                  <textarea value={r.message} maxLength={400} rows={2} aria-invalid={!!fieldErr(n, "message")} onChange={(e) => update(r.key, { message: e.target.value })} placeholder="What should neighbors know?" />
                  {fieldErr(n, "message") && <em className="field-error">{fieldErr(n, "message")}</em>}
                </label>
                <div className="notice-row-meta">
                  <fieldset aria-invalid={!!fieldErr(n, "severity")}>
                    <legend>Severity</legend>
                    {(["urgent", "advisory", "community"] as const).map((s) => (
                      <label key={s} className={`sev-pick${r.severity === s ? " on" : ""}`}>
                        <input type="radio" name={`sev-${r.key}`} checked={r.severity === s} onChange={() => update(r.key, { severity: s })} />
                        <SeverityBadge severity={s} />
                      </label>
                    ))}
                    {fieldErr(n, "severity") && <em className="field-error">{fieldErr(n, "severity")}</em>}
                  </fieldset>
                  <label>
                    Expires (optional)
                    <input type="datetime-local" value={r.expires} aria-invalid={!!fieldErr(n, "expiresAt")} onChange={(e) => update(r.key, { expires: e.target.value })} />
                    {fieldErr(n, "expiresAt") && <em className="field-error">{fieldErr(n, "expiresAt")}</em>}
                  </label>
                </div>
              </li>
            )
          })}
        </ol>
        <div className="staff-actions">
          <button type="button" className="btn btn-ghost" disabled={rows.length >= 10} onClick={() => setRows((rs) => [...rs, blankRow(Date.now())])}>
            + Add another notice
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            Publish {rows.length} {rows.length === 1 ? "notice" : "notices"}
          </button>
        </div>
      </form>

      <section className="staff-card">
        <div className="staff-card-head">
          <h2>On the board now</h2>
          <small>{list.length} active · sorted Urgent → Advisory → Community, newest first</small>
        </div>
        {list.length === 0 ? (
          <p className="bulletin-empty">No active notices.</p>
        ) : (
          <>
            <label className="select-all">
              <input type="checkbox" checked={allOn} onChange={() => setSelected(allOn ? [] : list.map((n) => n.id))} /> Select all
            </label>
            <ul className="staff-notices">
              {list.map((n) => (
                <li key={n.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={selected.includes(n.id)}
                      onChange={() => setSelected((s) => (s.includes(n.id) ? s.filter((x) => x !== n.id) : [...s, n.id]))}
                    />
                    <span>
                      <SeverityBadge severity={n.severity} /> {n.demo && <span className="demo-tag">Demo</span>}
                      <b>{n.title}</b>
                      <small>{n.expiresAt ? `Expires ${new Date(n.expiresAt).toLocaleString()}` : "No expiration"}</small>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="staff-actions">
          {confirm ? (
            <>
              <span className="confirm-text">Remove {selected.length} selected?</span>
              <button className="btn btn-ghost" onClick={() => setConfirm(false)}>
                Keep them
              </button>
              <button className="btn btn-primary danger" disabled={busy} onClick={remove}>
                Yes, remove
              </button>
            </>
          ) : (
            <button className="btn btn-secondary" disabled={!selected.length} onClick={() => setConfirm(true)}>
              Remove selected ({selected.length})
            </button>
          )}
        </div>
        {import.meta.env.DEV && (
          <button className="vp-link demo-load" onClick={loadDemo}>
            Load fictional demo notices (dev only)
          </button>
        )}
      </section>
    </div>
  )
}

/* ── Event schedule desk (planner) ─────────────────────────── */
const DURATIONS = [30, 45, 60, 90, 120, 150, 180, 240]
const newRequestId = () => crypto.randomUUID()

function ScheduleDesk({ notify, mail }: { notify: (m: string) => void; mail: "resend" | "sandbox" }) {
  const options = useMemo(() => [...upcomingEvents].sort((a, b) => a.dateISO.localeCompare(b.dateISO)), [])
  const [eventId, setEventId] = useState(options[0]?.id ?? 0)
  const event = options.find((e) => e.id === eventId)
  const [date, setDate] = useState("")
  const [time, setTime] = useState("")
  const [mins, setMins] = useState(60)
  const [requestId, setRequestId] = useState(newRequestId)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<RescheduleResult | null>(null)
  const [error, setError] = useState("")
  const [outbox, setOutbox] = useState<{ to: string; subject: string; text: string; at: string; provider: string }[]>([])

  const loadOutbox = useCallback(() => {
    api<{ outbox: typeof outbox }>("/outbox").then((o) => setOutbox(o.outbox)).catch(() => {})
  }, [])
  useEffect(loadOutbox, [loadOutbox])

  useEffect(() => {
    if (!event) return
    setDate(event.dateISO)
    setTime(inputFromClock(event.time))
    setMins(event.durationMins)
    setResult(null)
    setError("")
    setRequestId(newRequestId())
  }, [eventId]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!event) return
    setBusy(true)
    setError("")
    try {
      const res = await api<RescheduleResult>(`/events/${event.id}/schedule`, {
        method: "POST",
        body: {
          requestId, // reused on retry, so a resend never duplicates emails
          title: event.title,
          current: { dateISO: event.dateISO, time: event.time, durationMins: event.durationMins },
          next: { dateISO: date, time: clockFromInput(time), durationMins: mins },
        },
      })
      setResult(res)
      setRequestId(newRequestId())
      announce("events")
      loadOutbox()
      notify(`Schedule saved · ${res.emailed} ${res.emailed === 1 ? "email" : "emails"} sent`)
    } catch (e) {
      const ae = e as ApiError
      setError(ae.status === 502 ? "Saved, but some emails failed. Press save again to retry just those." : ae.message)
      if (ae.status === 502) setResult(ae.body as unknown as RescheduleResult)
    } finally {
      setBusy(false)
    }
  }

  const change = event ? getChange(event.id) : undefined
  return (
    <div className="staff-grid">
      <form className="staff-card" onSubmit={save}>
        <div className="staff-card-head">
          <h2>Reschedule an event</h2>
          <small>Affected users get one email with the old and new time.</small>
        </div>
        <label>
          Event
          <select value={eventId} onChange={(e) => setEventId(Number(e.target.value))}>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.date} · {o.time} — {o.title}
              </option>
            ))}
          </select>
        </label>
        {event && (
          <p className="schedule-now">
            Currently <b>{event.date} · {event.time}</b> for {formatDuration(event.durationMins)}
            {change && <span className="changed-badge">Changed</span>}
          </p>
        )}
        <div className="schedule-fields">
          <label>
            New date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label>
            New start
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
          </label>
          <label>
            Duration
            <select value={mins} onChange={(e) => setMins(Number(e.target.value))}>
              {[...new Set([...DURATIONS, mins])].sort((a, b) => a - b).map((m) => (
                <option key={m} value={m}>
                  {formatDuration(m)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {date && time && (
          <p className="schedule-preview">
            New: <b>{formatShortDate(fromISODate(date))} · {clockFromInput(time)}</b>
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {result && !error && (
          <p className="form-success" role="status">
            ✓ Saved. {result.recipients} affected {result.recipients === 1 ? "person" : "people"} · {result.emailed} emailed
            {result.alreadySent ? ` · ${result.alreadySent} already notified` : ""}
          </p>
        )}
        <div className="staff-actions">
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save schedule change"}
          </button>
        </div>
      </form>

      <section className="staff-card">
        <div className="staff-card-head">
          <h2>Email outbox</h2>
          <small>
            {mail === "resend" ? "Sending through Resend." : "Sandbox mode: emails are recorded here, not delivered."}
          </small>
        </div>
        {outbox.length === 0 ? (
          <p className="bulletin-empty">No schedule-change emails yet.</p>
        ) : (
          <ul className="outbox">
            {outbox.slice(0, 12).map((m, i) => (
              <li key={i}>
                <b>{m.subject}</b>
                <small>
                  To {m.to} · {new Date(m.at).toLocaleTimeString()} · {m.provider}
                </small>
                <pre>{m.text.split("\n").filter((l) => /^(Was|Now):/.test(l)).join("\n")}</pre>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
