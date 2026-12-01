import { useState } from "react"
import { getChange } from "@/lib/eventChanges"
import { getNotifyEmail, setNotifyEmail, syncItinerary } from "@/lib/api"
import type { EventItem, Page } from "@/types"
import { useStoredState } from "@/hooks"
import { VibePlanner } from "@/components/VibePlanner"
import { DEFAULT_PREFS, type Prefs, indoorAlternative } from "@/lib/recommend"
import type { VibeId } from "@/lib/vibes"
import { forecastFor, isRough, useForecast } from "@/lib/weather"
import { formatMiles, straightLineMiles } from "@/lib/geo"
import { copyText } from "@/lib/share"
import { shareLink } from "@/lib/sharePlan"
import { addDays, formatLongDate, formatRange, fromISODate, toISODate } from "@/lib/dates"
import { formatDuration } from "@/lib/time"
import {
  type Plan,
  type PlanItem,
  type Stop,
  clockFromInput,
  formatClock,
  inputFromClock,
  itemKey,
  overlappingKeys,
  plannableWeekends,
  plannedEventIds,
  stopsFor,
} from "@/lib/plan"
import { Button } from "@/components/Button"
import { Icon } from "@/components/Icon"
import { Mascot } from "@/components/Mascot"

type Draft = { key?: string; title: string; time: string; durationMins: number }
const EMPTY_DRAFT: Draft = { title: "", time: "12:00", durationMins: 60 }

export function Planner({
  plan,
  setPlan,
  openEvent,
  navigate,
  notify,
}: {
  plan: Plan
  setPlan: React.Dispatch<React.SetStateAction<Plan>>
  openEvent: (id: number) => void
  navigate: (p: Page) => void
  notify: (m: string) => void
}) {
  const weekends = plannableWeekends()
  const [weekendIdx, setWeekendIdx] = useState(0)
  const [day, setDay] = useState<"saturday" | "sunday">("saturday")
  const [vibe, setVibe] = useStoredState<VibeId>("sf-vibe", "cozy")
  const [prefs, setPrefs] = useStoredState<Prefs>("sf-prefs", DEFAULT_PREFS)
  const forecast = useForecast()
  const [draft, setDraft] = useState<Draft | null>(null)

  const saturday = fromISODate(weekends[weekendIdx])
  const sunday = addDays(saturday, 1)
  const satISO = toISODate(saturday)
  const sunISO = toISODate(sunday)
  const dateISO = day === "saturday" ? satISO : sunISO
  const stops = stopsFor(plan, dateISO)
  const overlaps = overlappingKeys(stops)
  const count = stops.length
  const weather = forecastFor(forecast, dateISO)
  const dayLabel = day === "saturday" ? "Saturday" : "Sunday"

  const addEvents = (events: EventItem[]) => {
    const have = new Set((plan[dateISO] ?? []).map(itemKey))
    const fresh = events.filter((e) => !have.has(`e${e.id}`))
    setDayItems((items) => [...items, ...fresh.map((e) => ({ kind: "event" as const, id: e.id }))])
    notify(
      fresh.length
        ? `Added ${fresh.length} ${fresh.length === 1 ? "stop" : "stops"} to ${dayLabel}!`
        : `Those are already on ${dayLabel}`,
    )
  }
  const replaceEvents = (events: EventItem[]) => {
    setDayItems((items) => [
      ...items.filter((i) => i.kind === "custom"),
      ...events.map((e) => ({ kind: "event" as const, id: e.id })),
    ])
    notify(`${dayLabel} refreshed—your own stops stayed put ♡`)
  }
  const swapStop = (stop: Stop, alt: EventItem) => {
    setDayItems((items) =>
      items.map((i) => (itemKey(i) === stop.key ? { kind: "event" as const, id: alt.id } : i)),
    )
    notify(`Swapped in ${alt.title}—staying dry!`)
  }

  const setDayItems = (fn: (items: PlanItem[]) => PlanItem[]) =>
    setPlan((p) => ({ ...p, [dateISO]: fn(p[dateISO] ?? []) }))

  /**
   * Optimistic remove: the card disappears at once, then the change is saved
   * (this device + the server copy used for schedule-change emails). If either
   * save fails, the event comes back with an error message.
   */
  const remove = async (stop: Stop) => {
    const iso = dateISO
    const before = plan[iso] ?? []
    const index = before.findIndex((i) => itemKey(i) === stop.key)
    const nextPlan = { ...plan, [iso]: before.filter((i) => itemKey(i) !== stop.key) }
    setPlan(nextPlan)
    setRemoveError("")
    try {
      localStorage.setItem("sf-plan-v2", JSON.stringify(nextPlan))
      if (stop.item.kind === "event") await syncItinerary(plannedEventIds(nextPlan))
      notify(`Removed ${stop.title}`)
    } catch (e) {
      setPlan((p) => {
        const items = p[iso] ?? []
        if (items.some((i) => itemKey(i) === stop.key)) return p
        const restored = [...items]
        restored.splice(Math.max(0, Math.min(index, restored.length)), 0, stop.item)
        return { ...p, [iso]: restored }
      })
      const why = e instanceof Error && e.message ? e.message : "the save didn't go through"
      setRemoveError(`Couldn't remove ${stop.title}—${why} It's back in your plan.`)
    }
  }
  const [removeError, setRemoveError] = useState("")
  const [email, setEmail] = useState(getNotifyEmail)
  const [emailState, setEmailState] = useState<"idle" | "saving" | "saved" | "error">(getNotifyEmail() ? "saved" : "idle")
  const saveEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = email.trim()
    setEmailState("saving")
    try {
      await syncItinerary(plannedEventIds(plan), clean)
      setNotifyEmail(clean)
      setEmailState("saved")
      notify(clean ? "We'll email you if a planned event moves ✉" : "Schedule-change emails turned off")
    } catch (err) {
      setEmailState("error")
      notify((err as Error).message)
    }
  }

  const saveDraft = () => {
    if (!draft) return
    const title = draft.title.trim()
    const time = clockFromInput(draft.time)
    if (!title || !time) {
      notify("Give your stop a name and a start time")
      return
    }
    const item: PlanItem = {
      kind: "custom",
      key: draft.key ?? `c${Date.now().toString(36)}`,
      title,
      time,
      durationMins: draft.durationMins,
    }
    setDayItems((items) =>
      draft.key
        ? items.map((i) => (itemKey(i) === draft.key ? item : i))
        : [...items, item],
    )
    notify(draft.key ? "Stop updated!" : "Your own little stop is on the plan!")
    setDraft(null)
  }

  const sharePlan = async () => {
    const days = Object.fromEntries(
      [satISO, sunISO].filter((iso) => (plan[iso] ?? []).length).map((iso) => [iso, plan[iso]]),
    )
    if (!Object.keys(days).length) {
      notify("Add a stop first—then there's something to share!")
      return
    }
    const ok = await copyText(shareLink(days, "Maya"))
    notify(ok ? "Plan link copied—friends can open it and add it to theirs ♡" : "Couldn't reach your clipboard")
  }

  const switchWeekend = (delta: number) => {
    setWeekendIdx((i) => Math.min(Math.max(i + delta, 0), weekends.length - 1))
    setDraft(null)
  }

  return (
    <main className="page planner-page">
      <section className="planner-title">
        <div>
          <span className="eyebrow">
            MY WEEKEND · {formatRange(saturday, sunday).toUpperCase()}
          </span>
          <h1>
            Let's make weekend magic! <em>✦</em>
          </h1>
          <p>Line up your adventures—we'll keep the timing honest.</p>
        </div>
        <div className="planner-actions">
          <Button variant="secondary" onClick={sharePlan} className="share-btn">
            <Icon name="share" /> Share
          </Button>
          <Button
            onClick={() => notify("Saved on this device—future you says thanks!")}
          >
            Save Plan
          </Button>
        </div>
      </section>
      <VibePlanner
        vibe={vibe}
        setVibe={setVibe}
        prefs={prefs}
        setPrefs={setPrefs}
        dateISO={dateISO}
        dayLabel={dayLabel}
        day={day}
        saturdayISO={satISO}
        sundayISO={sunISO}
        forecast={forecast}
        onPickDay={(d) => {
          setDay(d)
          setDraft(null)
        }}
        onNextWeekend={weekendIdx < weekends.length - 1 ? () => switchWeekend(1) : undefined}
        stops={stops}
        weather={weather}
        onAdd={addEvents}
        onReplace={replaceEvents}
        openEvent={openEvent}
      />
      <div className="planner-grid">
        <section>
          <div className="weekend-switch">
            <button
              onClick={() => switchWeekend(-1)}
              disabled={weekendIdx === 0}
              aria-label="Previous weekend"
            >
              ←
            </button>
            <b>
              {weekendIdx === 0
                ? "This weekend"
                : weekendIdx === 1
                  ? "Next weekend"
                  : `In ${weekendIdx} weekends`}
              <small>{formatRange(saturday, sunday)}</small>
            </b>
            <button
              onClick={() => switchWeekend(1)}
              disabled={weekendIdx === weekends.length - 1}
              aria-label="Next weekend"
            >
              →
            </button>
          </div>
          <div className="day-tabs">
            {(
              [
                ["saturday", "SAT", "Saturday", satISO],
                ["sunday", "SUN", "Sunday", sunISO],
              ] as const
            ).map(([d, short, label, iso]) => (
              <button
                key={d}
                className={day === d ? "active" : ""}
                onClick={() => {
                  setDay(d)
                  setDraft(null)
                }}
              >
                <span>{short}</span>
                <b>
                  {label} {fromISODate(iso).getDate()}
                </b>
                <small>{(plan[iso] ?? []).length} adventures</small>
              </button>
            ))}
          </div>
          {count >= 3 && (
            <div className="day-complete" key={`done-${dateISO}`}>
              <Mascot state="celebrate" once then="idle" scale={2} />
              <span>
                <b>{dayLabel} is complete!</b>
                <small>{count} little adventures lined up ✦</small>
              </span>
            </div>
          )}
          {removeError && (
            <p className="form-error timeline-error" role="alert">
              {removeError}
            </p>
          )}
          <div className="timeline">
            {count === 0 && !draft ? (
              <div className="timeline-empty">
                <Mascot state="sleep" mood="sleepy" scale={3} />
                <h3>A whole day of possibility</h3>
                <p>Add a tiny adventure to start your story.</p>
                <Button onClick={() => navigate("discover")}>
                  Find something fun
                </Button>
              </div>
            ) : (
              stops.map((stop, index) => {
                const prev = stops[index - 1]
                const gap = prev ? stop.start - prev.end : 0
                const clash = overlaps.get(stop.key)
                const e = stop.event
                const change = e ? getChange(e.id) : undefined
                return (
                  <div key={stop.key}>
                    {prev && (
                      <div className={`travel-time${gap < 0 ? " is-tight" : ""}`}>
                        <span>↓</span>
                        <b>
                          {gap < 0
                            ? "Overlaps the previous stop"
                            : gap === 0
                              ? "Back-to-back"
                              : `${formatDuration(gap)} free`}
                        </b>
                        <small>
                          {prev.event && e
                            ? `${formatMiles(straightLineMiles(prev.event, e))} apart · straight-line, route time not connected yet`
                            : "route time not connected yet"}
                        </small>
                      </div>
                    )}
                    <div className={`timeline-item${clash ? " has-conflict" : ""}`}>
                      <div className="time">
                        <b>{stop.time}</b>
                        <small>
                          <span className="time-end">to {formatClock(stop.end)} · </span>
                          {formatDuration(stop.durationMins)}
                        </small>
                      </div>
                      <article
                        style={
                          {
                            "--card-color": e?.color ?? "#FFF3D6",
                          } as React.CSSProperties
                        }
                      >
                        <span className="drag" aria-hidden="true">
                          {e?.icon ?? "✎"}
                        </span>
                        {e ? (
                          <img src={e.image} alt="" />
                        ) : (
                          <span className="custom-thumb" aria-hidden="true">
                            ☕
                          </span>
                        )}
                        <button
                          onClick={() =>
                            e
                              ? openEvent(e.id)
                              : stop.item.kind === "custom" &&
                                setDraft({
                                  key: stop.key,
                                  title: stop.title,
                                  time: inputFromClock(stop.time),
                                  durationMins: stop.durationMins,
                                })
                          }
                        >
                          <small>{e ? e.category : "Your stop · tap to edit"}</small>
                          <h3>{stop.title}</h3>
                          {e && (
                            <p>
                              <Icon name="pin" size={14} /> {e.neighborhood}
                            </p>
                          )}
                          {(clash || change) && (
                            <span className="stop-badges">
                              {change && (
                                <em className="changed-badge" title={`Was ${change.previous.time} on ${formatLongDate(fromISODate(change.previous.dateISO))}`}>
                                  ✎ Changed
                                </em>
                              )}
                              {clash && (
                                <em className="conflict-badge">
                                  <span aria-hidden="true">⚠</span> Time conflict
                                  <span className="conflict-with"> · overlaps {clash}</span>
                                </em>
                              )}
                            </span>
                          )}
                          {change && (
                            <small className="changed-note">
                              Was {formatLongDate(fromISODate(change.previous.dateISO)).replace(/,.*/, "")} {change.previous.time} → now {stop.time}
                            </small>
                          )}
                        </button>
                        <button
                          className="remove"
                          onClick={() => remove(stop)}
                          aria-label={`Remove ${stop.title}`}
                        >
                          <Icon name="close" size={15} />
                          <span>Remove</span>
                        </button>
                      </article>
                    </div>
                    {e && e.setting === "outdoor" && weather && isRough(weather.kind) && (
                      <WeatherWarning
                        stop={stop}
                        weatherText={`${weather.condition}${weather.precip != null ? `, ${weather.precip}% chance of rain` : ""}, ${weather.high}°`}
                        alt={indoorAlternative(stop, stops)}
                        onSwap={(alt) => swapStop(stop, alt)}
                        openEvent={openEvent}
                      />
                    )}
                  </div>
                )
              })
            )}
            {count > 1 && (
              <div className="conflict-note">
                <span>{overlaps.size ? "!" : "✦"}</span>
                <div>
                  <b>
                    {overlaps.size
                      ? `${overlaps.size} stops overlap—swap or remove one to make it work`
                      : "No time overlaps—your timing looks lovely!"}
                  </b>
                  <small>
                    Based on sample start times and durations; travel time isn't
                    included yet.
                  </small>
                </div>
              </div>
            )}
            {draft ? (
              <form
                className="stop-form"
                onSubmit={(ev) => {
                  ev.preventDefault()
                  saveDraft()
                }}
              >
                <b>{draft.key ? "Edit your stop" : "Add your own stop"}</b>
                <label>
                  What
                  <input
                    autoFocus
                    value={draft.title}
                    maxLength={60}
                    placeholder="Coffee with Jamie, nap, bookstore…"
                    onChange={(ev) => setDraft({ ...draft, title: ev.target.value })}
                  />
                </label>
                <div className="stop-form-row">
                  <label>
                    Starts
                    <input
                      type="time"
                      value={draft.time}
                      onChange={(ev) => setDraft({ ...draft, time: ev.target.value })}
                    />
                  </label>
                  <label>
                    For
                    <select
                      value={draft.durationMins}
                      onChange={(ev) =>
                        setDraft({ ...draft, durationMins: Number(ev.target.value) })
                      }
                    >
                      {[30, 45, 60, 90, 120, 180, 240].map((m) => (
                        <option key={m} value={m}>
                          {formatDuration(m)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="stop-form-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setDraft(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {draft.key ? "Save changes" : "Add stop"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="add-slot-row">
                <button className="add-slot" onClick={() => navigate("discover")}>
                  + Add another adventure
                </button>
                <button className="add-slot" onClick={() => setDraft(EMPTY_DRAFT)}>
                  ✎ Add your own stop
                </button>
              </div>
            )}
          </div>
          <form className="notify-card" onSubmit={saveEmail}>
            <span className="notify-icon" aria-hidden="true">
              ✉
            </span>
            <label>
              <b>Email me if a planned event moves</b>
              <small>We'll only write when an event in your weekend changes time.</small>
              <span className="notify-row">
                <input
                  type="email"
                  value={email}
                  placeholder="you@example.com"
                  onChange={(ev) => {
                    setEmail(ev.target.value)
                    setEmailState("idle")
                  }}
                />
                <button className="btn btn-secondary" type="submit" disabled={emailState === "saving"}>
                  {emailState === "saved" ? "✓ Saved" : emailState === "saving" ? "Saving…" : "Save"}
                </button>
              </span>
            </label>
          </form>
        </section>
        <aside className="weekend-progress">
          <div className="progress-art">
            <span>☀</span>
            <span className="progress-mascot" key={count >= 3 ? "done" : "wip"}>
              {count >= 3 ? (
                <Mascot state="celebrate" once then="idle" scale={3} label="Pip celebrating a full day" />
              ) : count === 0 ? (
                <Mascot state="sleep" mood="sleepy" scale={3} />
              ) : (
                <Mascot mood="curious" scale={3} />
              )}
            </span>
            <div className="tiny-city">
              ▥ ▦ ▤ <i>▰</i>
            </div>
            <b>{count >= 3 ? "✦ COMPLETE ✦" : `${count}/3 PLANS`}</b>
          </div>
          <h3>{count >= 3 ? "Weekend magic unlocked!" : "Your weekend is blooming"}</h3>
          <p>
            {count >= 3
              ? "That is one very cute day."
              : `Add ${3 - Math.min(count, 3)} more adventure${
                  count === 2 ? "" : "s"
                } to fill your day.`}
          </p>
          <div className="progress">
            <i style={{ width: `${Math.min((count / 3) * 100, 100)}%` }} />
          </div>
          <Button variant="secondary" onClick={() => navigate("generator")}>
            Need inspiration? <span>→</span>
          </Button>
        </aside>
      </div>
    </main>
  )
}

function WeatherWarning({
  stop,
  weatherText,
  alt,
  onSwap,
  openEvent,
}: {
  stop: Stop
  weatherText: string
  alt?: EventItem
  onSwap: (alt: EventItem) => void
  openEvent: (id: number) => void
}) {
  return (
    <div className="weather-warning" role="note">
      <span aria-hidden="true">☂</span>
      <div>
        <b>
          {stop.title} is outdoors—forecast says {weatherText}.
        </b>
        {alt ? (
          <small>
            Cozy backup:{" "}
            <button className="link-btn" onClick={() => openEvent(alt.id)}>
              {alt.title}
            </button>{" "}
            at {alt.time} (indoors).
          </small>
        ) : (
          <small>Pack a raincoat—no indoor swap fits this time slot.</small>
        )}
      </div>
      {alt && (
        <button className="btn btn-secondary" onClick={() => onSwap(alt)}>
          Swap
        </button>
      )}
    </div>
  )
}
