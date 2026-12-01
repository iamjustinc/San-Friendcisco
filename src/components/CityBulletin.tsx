import { useState } from "react"
import type { Notice } from "@/lib/api"

export const SEVERITY_META = {
  urgent: { label: "Urgent", icon: "⚠" },
  advisory: { label: "Advisory", icon: "▲" },
  community: { label: "Community", icon: "♡" },
} as const

export function SeverityBadge({ severity }: { severity: Notice["severity"] }) {
  const m = SEVERITY_META[severity]
  return (
    <span className={`sev-badge sev-${severity}`}>
      <span aria-hidden="true">{m.icon}</span> {m.label}
    </span>
  )
}

const posted = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" })
const until = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })

/** Slim banner above the hero for the highest-priority urgent notice. */
export function UrgentBanner({ notices }: { notices: Notice[] | null }) {
  const top = notices?.[0]
  if (!top || top.severity !== "urgent") return null
  return (
    <div className="urgent-banner" role="alert">
      <span className="urgent-banner-icon" aria-hidden="true">
        ⚠
      </span>
      <b className="urgent-banner-label">Urgent</b>
      <span className="urgent-banner-text">
        <strong>{top.title}</strong> <span>— {top.message}</span>
      </span>
      {top.demo && <span className="demo-tag">Demo</span>}
      <a className="urgent-banner-link" href="#city-bulletin">
        Details
      </a>
    </div>
  )
}

const VISIBLE = 3

/** Neighborhood noticeboard from the mayor's office. */
export function CityBulletin({ notices, error, compact = false }: { notices: Notice[] | null; error: string | null; compact?: boolean }) {
  const [all, setAll] = useState(false)
  const list = notices ?? []
  const shown = all ? list : list.slice(0, VISIBLE)
  return (
    <section className={`city-bulletin${compact ? " is-compact" : ""}`} id="city-bulletin" aria-labelledby="bulletin-title">
      <div className="bulletin-board">
        <header className="bulletin-head">
          <span className="bulletin-seal" aria-hidden="true">
            ★
          </span>
          <div>
            <span className="eyebrow">FROM THE MAYOR'S OFFICE</span>
            <h2 id="bulletin-title">City Bulletin</h2>
          </div>
          {list.length > 0 && (
            <span className="bulletin-count">
              {list.length} active {list.length === 1 ? "notice" : "notices"}
            </span>
          )}
        </header>

        {notices === null ? (
          <p className="bulletin-empty">Checking the noticeboard…</p>
        ) : list.length === 0 ? (
          <p className="bulletin-empty">
            {error ? "The noticeboard is taking a nap—try again soon." : "All quiet in San Friendcisco. No notices right now ✿"}
          </p>
        ) : (
          <ul className="bulletin-list">
            {shown.map((n, i) => (
              <li key={n.id} className={`notice notice-${n.severity}`} style={{ "--tilt": `${[-0.6, 0.5, -0.3, 0.4][i % 4]}deg` } as React.CSSProperties}>
                <span className="notice-pin" aria-hidden="true" />
                <div className="notice-top">
                  <SeverityBadge severity={n.severity} />
                  {n.demo && <span className="demo-tag" title="Fictional demo notice">Demo</span>}
                </div>
                <h3>{n.title}</h3>
                <p>{n.message}</p>
                <small>
                  Posted {posted(n.createdAt)}
                  {n.expiresAt && <> · until {until(n.expiresAt)}</>}
                </small>
              </li>
            ))}
          </ul>
        )}

        {list.length > VISIBLE && (
          <button className="bulletin-more" onClick={() => setAll((a) => !a)} aria-expanded={all}>
            {all ? "Show fewer" : `View all ${list.length} notices`} <span aria-hidden="true">{all ? "▴" : "▾"}</span>
          </button>
        )}
      </div>
    </section>
  )
}
