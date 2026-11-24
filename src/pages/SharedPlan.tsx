import { useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import type { Page } from "@/types"
import { Mascot } from "@/components/Mascot"
import { PixelSprite } from "@/components/PixelSprite"
import { formatLongDate, fromISODate, toISODate } from "@/lib/dates"
import { type Plan, stopsFor } from "@/lib/plan"
import { decodePlan, mergeShared } from "@/lib/sharePlan"
import { formatDuration } from "@/lib/time"

/** Phase 7: read-only preview of a weekend a friend shared by link. */
export function SharedPlan({
  plan,
  setPlan,
  navigate,
  openEvent,
  notify,
}: {
  plan: Plan
  setPlan: React.Dispatch<React.SetStateAction<Plan>>
  navigate: (p: Page) => void
  openEvent: (id: number) => void
  notify: (m: string) => void
}) {
  const [params] = useSearchParams()
  const shared = useMemo(() => decodePlan(params.get("p")), [params])
  const [confirm, setConfirm] = useState(false)
  const [done, setDone] = useState(false)

  if (!shared)
    return (
      <main className="page shared-page">
        <section className="shared-empty">
          <Mascot state="think" mood="curious" scale={4} label="Pip looking puzzled" />
          <h1>Hmm, this link looks scrambled</h1>
          <p>The shared plan couldn't be read. Ask your friend to copy the link again.</p>
          <button className="btn btn-primary" onClick={() => navigate("planner")}>
            Go to my weekend
          </button>
        </section>
      </main>
    )

  const dates = Object.keys(shared.days).sort()
  const today = toISODate(new Date())
  const past = dates.every((d) => d < today)
  const from = shared.from || "A friend"
  const total = dates.reduce((n, d) => n + shared.days[d].length, 0)

  const apply = (mode: "add" | "replace") => {
    const { plan: next, added } = mergeShared(plan, shared.days, mode)
    setPlan(next)
    setDone(true)
    setConfirm(false)
    notify(
      added
        ? `${mode === "replace" ? "Swapped in" : "Added"} ${added} ${added === 1 ? "stop" : "stops"} from ${from}!`
        : "You already have everything from this plan ♡",
    )
  }

  return (
    <main className="page shared-page">
      <section className="shared-hero">
        <Mascot state="wave" once scale={4} label="Pip waving" />
        <div>
          <span className="eyebrow">A SHARED WEEKEND ♡</span>
          <h1>{from} shared a weekend with you</h1>
          <p>
            {total} {total === 1 ? "stop" : "stops"} across{" "}
            {dates.map((d) => fromISODate(d).toLocaleDateString("en-US", { weekday: "long" })).join(" & ")}.
            Peek at the plan, then add it to yours.
          </p>
        </div>
      </section>

      {past && (
        <p className="shared-note">
          This plan is for dates that have already passed—you can still look, but there's nothing to add.
        </p>
      )}

      <div className="shared-days">
        {dates.map((iso) => (
          <section className="shared-day" key={iso}>
            <h2>{formatLongDate(fromISODate(iso))}</h2>
            <ol>
              {stopsFor(shared.days, iso).map((s) => (
                <li key={s.key}>
                  <time>{s.time}</time>
                  <button
                    className="shared-stop"
                    onClick={() => s.event && openEvent(s.event.id)}
                    disabled={!s.event}
                  >
                    <span className="vp-thumb" style={{ background: s.event?.color ?? "#FFF3D6" }}>
                      {s.event ? <PixelSprite category={s.event.category} size={32} /> : <b>✎</b>}
                    </span>
                    <span>
                      <strong>{s.title}</strong>
                      <small>
                        {s.event ? `${s.event.neighborhood} · ` : "Their own stop · "}
                        {formatDuration(s.durationMins)}
                      </small>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      {!past && (
        <div className="shared-actions">
          {done ? (
            <>
              <button className="btn btn-primary" onClick={() => navigate("planner")}>
                Open My Weekend →
              </button>
              <small>Saved on this device. Your existing stops were kept unless you chose replace.</small>
            </>
          ) : confirm ? (
            <div className="vp-confirm">
              <b>Replace your plans on {dates.length === 1 ? "that day" : "those days"}?</b>
              <small>Your current stops on {dates.map((d) => formatLongDate(fromISODate(d))).join(" and ")} will be swapped for {from}'s.</small>
              <div>
                <button className="btn btn-ghost" onClick={() => setConfirm(false)}>
                  Keep mine
                </button>
                <button className="btn btn-primary" onClick={() => apply("replace")}>
                  Yes, replace
                </button>
              </div>
            </div>
          ) : (
            <>
              <button className="btn btn-primary" onClick={() => apply("add")}>
                ✦ Add to my weekend
              </button>
              <button className="vp-link" onClick={() => setConfirm(true)}>
                Replace my plans with this instead…
              </button>
            </>
          )}
        </div>
      )}
      <small className="shared-footnote">
        Shared links carry the plan itself—no account needed. Events are sample listings.
      </small>
    </main>
  )
}
