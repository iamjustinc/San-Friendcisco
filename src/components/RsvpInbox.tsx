import { useState } from "react"
import type { EventItem } from "@/types"
import { eventById } from "@/data/events"
import { INVITATIONS, type Invitation, type RsvpStatus, friendColor } from "@/data/friends"
import { useStoredState } from "@/hooks"
import { toISODate } from "@/lib/dates"
import { isWeekendDate } from "@/lib/plan"
import { Mascot } from "./Mascot"

type Resolved = Invitation & { event: EventItem; status: RsvpStatus }

const LABEL: Record<RsvpStatus, string> = {
  pending: "Pending",
  going: "Going",
  maybe: "Maybe",
  declined: "Declined",
}

function Avatars({ names, you }: { names: string[]; you?: boolean }) {
  const all = you ? [...names, "You"] : names
  return (
    <span className="rsvp-avatars" aria-label={`Going: ${all.join(", ")}`}>
      {all.map((n) => (
        <span
          key={n}
          className={n === "You" ? "is-you" : ""}
          style={{ background: n === "You" ? "var(--pink)" : friendColor(n) }}
          title={n}
        >
          {n === "You" ? "♡" : n[0]}
        </span>
      ))}
    </span>
  )
}

/** Friend invitations with Yes / Maybe / No that actually reshape the page. */
export function RsvpInbox({
  notify,
  plannedIds,
  addToPlan,
  openEvent,
}: {
  notify: (m: string) => void
  plannedIds: number[]
  addToPlan: (id: number) => void
  openEvent: (id: number) => void
}) {
  const [rsvps, setRsvps] = useStoredState<Record<string, RsvpStatus>>("sf-rsvps", {})
  const [celebrate, setCelebrate] = useState<string | null>(null)
  const today = toISODate(new Date())

  const invites: Resolved[] = INVITATIONS.flatMap((inv) => {
    const event = eventById(inv.eventId)
    if (!event || event.dateISO < today) return []
    return [{ ...inv, event, status: rsvps[inv.id] ?? "pending" }]
  }).sort((a, b) => a.event.dateISO.localeCompare(b.event.dateISO))

  const by = (s: RsvpStatus) => invites.filter((i) => i.status === s)
  const pending = by("pending")
  const going = by("going")
  const maybe = by("maybe")
  const declined = by("declined")
  const featured = pending[0]

  const respond = (inv: Resolved, status: RsvpStatus) => {
    setRsvps((r) => ({ ...r, [inv.id]: status }))
    if (status === "going") {
      setCelebrate(inv.id)
      window.setTimeout(() => setCelebrate((c) => (c === inv.id ? null : c)), 1400)
      notify(`You're going! ${inv.from} will be delighted ♡`)
    } else if (status === "maybe") notify(`Saved to Maybe Plans—no pressure ✿`)
    else if (status === "declined") notify(`Declined ${inv.event.title}. You can undo anytime.`)
    else notify("Moved back to your invitations")
  }

  const Card = ({ inv }: { inv: Resolved }) => {
    const e = inv.event
    const inPlan = plannedIds.includes(e.id)
    const weekend = isWeekendDate(e.dateISO)
    return (
      <article className={`rsvp-card status-${inv.status}${celebrate === inv.id ? " is-celebrating" : ""}`}>
        {celebrate === inv.id && (
          <span className="rsvp-burst" aria-hidden="true">
            <i>♡</i>
            <i>✦</i>
            <i>♡</i>
            <i>✿</i>
            <i>✦</i>
          </span>
        )}
        <button className="rsvp-thumb" onClick={() => openEvent(e.id)} aria-label={`Open ${e.title}`}>
          <img src={e.image} alt="" />
        </button>
        <div className="rsvp-body">
          <span className={`rsvp-badge badge-${inv.status}`}>{LABEL[inv.status]}</span>
          <button className="rsvp-title" onClick={() => openEvent(e.id)}>
            {e.title}
          </button>
          <small>
            {e.date} · {e.time} · {e.neighborhood}
          </small>
          <p>
            <b>{inv.from}:</b> “{inv.note}”
          </p>
          <Avatars names={inv.attending} you={inv.status === "going"} />
        </div>
        <div className="rsvp-actions">
          {inv.status !== "going" && (
            <button className="rsvp-btn yes" onClick={() => respond(inv, "going")}>
              Yes!
            </button>
          )}
          {inv.status !== "maybe" && (
            <button className="rsvp-btn maybe" onClick={() => respond(inv, "maybe")}>
              Maybe
            </button>
          )}
          {inv.status !== "declined" && (
            <button className="rsvp-btn no" onClick={() => respond(inv, "declined")}>
              No
            </button>
          )}
          {inv.status === "going" &&
            (inPlan ? (
              <span className="rsvp-note">✓ In My Weekend</span>
            ) : weekend ? (
              <button className="rsvp-btn add" onClick={() => addToPlan(e.id)}>
                + Add to My Weekend
              </button>
            ) : (
              <span className="rsvp-note">Weekday plan</span>
            ))}
        </div>
      </article>
    )
  }

  return (
    <div className="rsvp-inbox">
      {featured ? (
        <div className="invite-banner" key={featured.id}>
          <span className="mail-art">✉</span>
          <div>
            <span className="eyebrow">A LITTLE LOVE NOTE</span>
            <h3>
              {featured.from} invited you to {featured.event.title}!
            </h3>
            <p>
              {featured.event.date} · {featured.event.time} — “{featured.note}”
            </p>
          </div>
          <div>
            <button className="btn btn-primary" onClick={() => respond(featured, "going")}>
              Yes!
            </button>
            <button className="btn btn-ghost" onClick={() => respond(featured, "maybe")}>
              Maybe
            </button>
            <button className="btn btn-ghost" onClick={() => respond(featured, "declined")}>
              No
            </button>
          </div>
        </div>
      ) : (
        <div className="invite-banner is-done">
          <span className="mail-art is-mascot">
            <Mascot state="celebrate" once then="idle" scale={2} label="Pip cheering" />
          </span>
          <div>
            <span className="eyebrow">INBOX ZERO</span>
            <h3>You're all caught up!</h3>
            <p>Every invitation has an answer. Change any of them below.</p>
          </div>
        </div>
      )}

      <div className="rsvp-counts" role="status">
        <span className="badge-pending">{pending.length} pending</span>
        <span className="badge-going">{going.length} going</span>
        <span className="badge-maybe">{maybe.length} maybe</span>
        <span className="badge-declined">{declined.length} declined</span>
      </div>

      <section className="rsvp-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">SAID YES ♡</span>
            <h2>Your upcoming plans with friends</h2>
          </div>
        </div>
        {going.length ? (
          <div className="rsvp-list">
            {going.map((inv) => (
              <Card key={inv.id} inv={inv} />
            ))}
          </div>
        ) : (
          <div className="rsvp-empty">
            <Mascot state="wave" once scale={2} />
            <p>Say yes to an invitation and it'll land here with your crew.</p>
          </div>
        )}
      </section>

      {pending.length > 1 && (
        <section className="rsvp-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">WAITING ON YOU</span>
              <h2>More invitations · {pending.length - 1}</h2>
            </div>
          </div>
          <div className="rsvp-list">
            {pending.slice(1).map((inv) => (
              <Card key={inv.id} inv={inv} />
            ))}
          </div>
        </section>
      )}

      {maybe.length > 0 && (
        <section className="rsvp-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CONSIDERING</span>
              <h2>Maybe plans</h2>
            </div>
          </div>
          <div className="rsvp-list">
            {maybe.map((inv) => (
              <Card key={inv.id} inv={inv} />
            ))}
          </div>
        </section>
      )}

      {declined.length > 0 && (
        <details className="rsvp-declined">
          <summary>
            Declined · {declined.length} <small>(tap to review or undo)</small>
          </summary>
          <div className="rsvp-list">
            {declined.map((inv) => (
              <Card key={inv.id} inv={inv} />
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
