import { useMemo, useState } from "react"
import type { Category, EventItem } from "@/types"
import { categories as ALL_CATEGORIES } from "@/data/events"
import { formatMiles, straightLineMiles } from "@/lib/geo"
import type { Stop } from "@/lib/plan"
import {
  type Prefs,
  type TimeWindow,
  WINDOWS,
  fits,
  recommendDay,
  slotOf,
  travelBuffer,
} from "@/lib/recommend"
import { formatDuration, parseClock } from "@/lib/time"
import { VIBES, type VibeId, vibeById } from "@/lib/vibes"
import { type DayForecast, type ForecastState, isRough } from "@/lib/weather"
import { Mascot, type MascotMood } from "./Mascot"
import { PixelSkyline, PixelSprite } from "./PixelSprite"
import { WEATHER_TIP, WeatherMini } from "./WeatherReport"

const BUDGETS = [
  { level: 0, label: "Free" },
  { level: 1, label: "$" },
  { level: 2, label: "$$" },
  { level: 3, label: "Any" },
]
const INTEREST_OPTIONS = ALL_CATEGORIES.filter((c): c is Category => c !== "All")

/** Pip's mood on the skyline reacts to the selected vibe. */
const VIBE_MOOD: Record<VibeId, MascotMood> = {
  cozy: "sleepy",
  artsy: "curious",
  foodie: "happy",
  main: "wink",
  outdoorsy: "happy",
  surprise: "surprised",
}

const shortTime = (t: string) => {
  const [hm, ap] = t.split(" ")
  return { hm, ap }
}

/**
 * The Weekend Vibe planner: pick a vibe (and, optionally, budget / time /
 * interests) and preview a themed, conflict-free adventure for the day.
 */
export function VibePlanner({
  vibe,
  setVibe,
  prefs,
  setPrefs,
  dateISO,
  dayLabel,
  day,
  saturdayISO,
  sundayISO,
  forecast,
  weather,
  stops,
  onPickDay,
  onNextWeekend,
  onAdd,
  onReplace,
  openEvent,
}: {
  vibe: VibeId
  setVibe: (v: VibeId) => void
  prefs: Prefs
  setPrefs: React.Dispatch<React.SetStateAction<Prefs>>
  dateISO: string
  dayLabel: string
  day: "saturday" | "sunday"
  saturdayISO: string
  sundayISO: string
  forecast: ForecastState
  weather?: DayForecast
  stops: Stop[]
  onPickDay: (d: "saturday" | "sunday") => void
  onNextWeekend?: () => void
  onAdd: (events: EventItem[]) => void
  onReplace: (events: EventItem[]) => void
  openEvent: (id: number) => void
}) {
  const [seed, setSeed] = useState(1)
  const [confirmReplace, setConfirmReplace] = useState(false)
  const [rolling, setRolling] = useState(false)
  const meta = vibeById(vibe)
  const customStops = stops.filter((s) => !s.event)

  // The vibe's full themed plan for the day, built around the user's own stops.
  const suggestions = useMemo(
    () =>
      recommendDay({
        dateISO,
        vibe,
        weather,
        existing: customStops,
        seed,
        maxPriceLevel: prefs.budget,
        window: prefs.window,
        interests: prefs.interests,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateISO, vibe, weather, seed, prefs, customStops.map((s) => `${s.key}${s.start}${s.end}`).join()],
  )

  // Which picks can join the current plan without clashing with planned events.
  const eventStops = stops.filter((s) => s.event)
  const plannedIds = new Set(eventStops.map((s) => s.event!.id))
  const clashWith = new Map<number, string>()
  const fitting: EventItem[] = []
  for (const { event } of suggestions) {
    if (plannedIds.has(event.id)) continue
    const blocker = eventStops.find(
      (s) => !fits([{ start: s.start, end: s.end, event: s.event }], slotOf(event)),
    )
    if (blocker) clashWith.set(event.id, blocker.title)
    else if (
      fits(
        fitting.map(slotOf).concat(stops.map((s) => ({ start: s.start, end: s.end, event: s.event }))),
        slotOf(event),
      )
    )
      fitting.push(event)
  }
  const alreadyAll = suggestions.length > 0 && suggestions.every((s) => plannedIds.has(s.event.id))
  const totalMins = suggestions.reduce((m, s) => m + s.event.durationMins, 0)
  const rough = weather && isRough(weather.kind)
  const otherDay = day === "saturday" ? "Sunday" : "Saturday"
  const replacedTitles = eventStops.map((s) => s.title)

  const pick = (v: VibeId, el?: HTMLElement) => {
    const rail = el?.parentElement
    if (el && rail && rail.scrollWidth > rail.clientWidth)
      rail.scrollTo({ left: el.offsetLeft - (rail.clientWidth - el.clientWidth) / 2, behavior: "smooth" })
    setVibe(v)
    setConfirmReplace(false)
    if (v === "surprise") setSeed((s) => s + 1)
  }
  const shuffle = () => {
    setRolling(true)
    setSeed((s) => s + 1)
    setConfirmReplace(false)
    window.setTimeout(() => setRolling(false), 450)
  }
  const prefsActive =
    prefs.budget !== 3 || prefs.window !== "all" || prefs.interests.length > 0

  return (
    <section
      className="vp"
      style={{ "--vibe": meta.color, "--vibe-ink": meta.ink } as React.CSSProperties}
      aria-label="Weekend vibe planner"
    >
      {/* ── Header: pixel SF + title + weather ───────────────── */}
      <header className="vp-head">
        <PixelSkyline />
        <span className="vp-walker" aria-hidden="true">
          <span className="vp-walker-track" key={vibe}>
            <Mascot state="celebrate" once then="walk" mood={VIBE_MOOD[vibe]} scale={2} />
          </span>
        </span>
        <div className="vp-title">
          <span className="eyebrow">1 · WEEKEND VIBE</span>
          <h3>How should it feel?</h3>
          <p>Pick a vibe and we'll sketch a little adventure for your {dayLabel}.</p>
        </div>
        <WeatherMini
          saturdayISO={saturdayISO}
          sundayISO={sundayISO}
          state={forecast}
          day={day}
          onPickDay={(d) => {
            onPickDay(d)
            setConfirmReplace(false)
          }}
        />
      </header>

      {/* ── Vibe cartridges ─────────────────────────────────── */}
      <div className="vp-vibes" role="radiogroup" aria-label="Weekend vibe">
        {VIBES.map((v) => (
          <button
            key={v.id}
            role="radio"
            aria-checked={vibe === v.id}
            className={`vp-vibe${vibe === v.id ? " active" : ""}`}
            style={{ "--chip": v.color, "--chip-ink": v.ink } as React.CSSProperties}
            onClick={(ev) => pick(v.id, ev.currentTarget)}
          >
            <span className="vp-vibe-icon" aria-hidden="true">
              {v.icon}
            </span>
            <span className="vp-vibe-text">
              <b>{v.label}</b>
              <small>{v.blurb}</small>
            </span>
            {vibe === v.id && (
              <span className="vp-vibe-check" aria-hidden="true">
                ✓
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Phase 6: personalization ─────────────────────────── */}
      <details className="vp-tune">
        <summary>
          <span className="vp-tune-icon" aria-hidden="true">
            ⚙
          </span>
          <b>Tune it to you</b>
          <span className="vp-tune-summary">
            <span>Budget · {BUDGETS.find((b) => b.level === prefs.budget)?.label}</span>
            <span>
              {WINDOWS[prefs.window].icon} {WINDOWS[prefs.window].label}
            </span>
            <span>♡ {prefs.interests.length ? `${prefs.interests.length} interest${prefs.interests.length === 1 ? "" : "s"}` : "Any interest"}</span>
          </span>
          {prefsActive && (
            <button
              type="button"
              className="vp-tune-reset"
              onClick={(e) => {
                e.preventDefault()
                setPrefs({ budget: 3, window: "all", interests: [] })
              }}
            >
              Reset
            </button>
          )}
        </summary>
        <div className="vp-tune-body">
          <div className="vp-field">
            <span>Budget per stop</span>
            <div className="vp-seg" role="radiogroup" aria-label="Budget">
              {BUDGETS.map((b) => (
                <button
                  key={b.level}
                  role="radio"
                  aria-checked={prefs.budget === b.level}
                  className={prefs.budget === b.level ? "active" : ""}
                  onClick={() => setPrefs((p) => ({ ...p, budget: b.level }))}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
          <div className="vp-field">
            <span>When you're free</span>
            <div className="vp-seg" role="radiogroup" aria-label="Availability">
              {(Object.keys(WINDOWS) as TimeWindow[]).map((w) => (
                <button
                  key={w}
                  role="radio"
                  aria-checked={prefs.window === w}
                  className={prefs.window === w ? "active" : ""}
                  onClick={() => setPrefs((p) => ({ ...p, window: w }))}
                >
                  {WINDOWS[w].icon} {WINDOWS[w].label}
                </button>
              ))}
            </div>
          </div>
          <div className="vp-field vp-field-wide">
            <span>Things you love</span>
            <div className="vp-interests">
              {INTEREST_OPTIONS.map((c) => {
                const on = prefs.interests.includes(c)
                return (
                  <button
                    key={c}
                    aria-pressed={on}
                    className={on ? "active" : ""}
                    onClick={() =>
                      setPrefs((p) => ({
                        ...p,
                        interests: p.interests.includes(c)
                          ? p.interests.filter((x) => x !== c)
                          : [...p.interests, c],
                      }))
                    }
                  >
                    <PixelSprite category={c} size={18} />
                    {c}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </details>

      {/* ── Adventure board ──────────────────────────────────── */}
      <div className={`vp-board${rolling ? " is-rolling" : ""}`} key={`${vibe}-${dateISO}-${seed}`}>
        <div className="vp-board-head">
          <div className="vp-badge" aria-hidden="true">
            {meta.deco.map((d, i) => (
              <span key={i} style={{ animationDelay: `${i * 0.25}s` }}>
                {d}
              </span>
            ))}
          </div>
          <div className="vp-board-title">
            <span className="eyebrow">
              {dayLabel.toUpperCase()} · {meta.label.toUpperCase()} QUEST
            </span>
            <h4>{meta.blurb}</h4>
            <div className="vp-board-stats">
              {suggestions.length > 0 && (
                <>
                  <span>✦ {suggestions.length} stops</span>
                  <span>⏱ {formatDuration(totalMins)}</span>
                </>
              )}
              {weather ? (
                <span className={rough ? "is-rough" : ""}>
                  {weather.icon} {weather.high}° · {WEATHER_TIP[weather.kind]}
                </span>
              ) : (
                <span className="is-muted">☁ No forecast yet—weather not factored in</span>
              )}
              {customStops.length > 0 && <span>✎ Planned around your own stops</span>}
            </div>
          </div>
        </div>

        {suggestions.length === 0 ? (
          <div className="vp-empty">
            <span className="vp-empty-art" aria-hidden="true">
              <Mascot state="sleep" mood="sleepy" scale={2} />
            </span>
            <div>
              <b>Nothing matches this combo… yet</b>
              <small>
                Your filters or custom stops leave no room for a {meta.label} pick on {dayLabel}.
              </small>
              <div className="vp-empty-actions">
                {prefsActive && (
                  <button className="btn btn-ghost" onClick={() => setPrefs({ budget: 3, window: "all", interests: [] })}>
                    Reset filters
                  </button>
                )}
                <button className="btn btn-ghost" onClick={() => onPickDay(day === "saturday" ? "sunday" : "saturday")}>
                  Try {otherDay}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <ol className="vp-timeline">
            {suggestions.map(({ event: e, reason }, i) => {
              const prev = suggestions[i - 1]?.event
              const clash = clashWith.get(e.id)
              const planned = plannedIds.has(e.id)
              const t = shortTime(e.time)
              const free = prev ? parseClock(e.time) - parseClock(prev.time) - prev.durationMins : 0
              return (
                <li key={e.id} style={{ "--i": i } as React.CSSProperties}>
                  {prev && (
                    <div className="vp-leg" aria-label="Getting there">
                      <span title="Straight-line distance">↝ {formatMiles(straightLineMiles(prev, e))}</span>
                      <span title="Rough travel allowance (not a route time)">
                        ⏳ ~{travelBuffer(prev, e)}m
                      </span>
                      <span title="Free time between stops">☕ {formatDuration(free)} free</span>
                    </div>
                  )}
                  <div className={`vp-stop${clash ? " has-clash" : ""}${planned ? " is-planned" : ""}`}>
                    <time className="vp-time">
                      <b>{t.hm}</b>
                      <small>{t.ap}</small>
                    </time>
                    <span className="vp-node" aria-hidden="true" />
                    <button className="vp-card" onClick={() => openEvent(e.id)}>
                      <span className="vp-thumb" style={{ background: e.color }}>
                        <PixelSprite category={e.category} size={38} />
                      </span>
                      <span className="vp-info">
                        <strong>{e.title}</strong>
                        <span className="vp-meta">
                          <span title="Neighborhood">📍 {e.neighborhood}</span>
                          <span title="Duration">⏱ {formatDuration(e.durationMins)}</span>
                          <span className="vp-price" title="Price">{e.price}</span>
                          <span
                            className={e.setting === "indoor" ? "is-in" : "is-out"}
                            title={e.setting === "indoor" ? "Indoors" : "Outdoors"}
                          >
                            {e.setting === "indoor" ? "⌂ In" : "✿ Out"}
                          </span>
                        </span>
                        <span className="vp-reason">✦ {reason}</span>
                      </span>
                      {planned && (
                        <span className="vp-flag is-ok" title="Already on your plan">
                          ✓ Planned
                        </span>
                      )}
                      {clash && (
                        <span className="vp-flag is-clash" title={`Overlaps ${clash}`}>
                          ⚠ Overlaps
                          <small>{clash}</small>
                        </span>
                      )}
                    </button>
                  </div>
                </li>
              )
            })}
          </ol>
        )}

        {/* ── Actions ─────────────────────────────────────────── */}
        {suggestions.length > 0 && (
          <div className="vp-actions">
            {fitting.length > 0 ? (
              <>
                <button className="btn btn-primary vp-primary" onClick={() => onAdd(fitting)}>
                  ✦{" "}
                  {fitting.length === suggestions.length
                    ? `Add this plan to ${dayLabel}`
                    : `Add ${fitting.length} ${fitting.length === 1 ? "stop" : "stops"} that fit`}
                </button>
                <button className={`btn btn-ghost vp-dice${rolling ? " is-rolling" : ""}`} onClick={shuffle}>
                  <span aria-hidden="true">⚄</span> Shuffle
                </button>
                {clashWith.size > 0 && (
                  <p className="vp-hint">
                    {clashWith.size} {clashWith.size === 1 ? "pick overlaps" : "picks overlap"} your
                    plan and will be skipped.
                  </p>
                )}
              </>
            ) : (
              <div className="vp-nofit">
                <span className="vp-nofit-art" aria-hidden="true">
                  {alreadyAll ? "♡" : "⌛"}
                </span>
                <div>
                  <b>{alreadyAll ? "This plan is already yours!" : `Your ${dayLabel} is cozy-full`}</b>
                  <small>
                    {alreadyAll
                      ? "Every stop here is already on your weekend."
                      : "Each pick overlaps something you've planned. Preview it, then swap it in—or try another day."}
                  </small>
                </div>
                <div className="vp-nofit-actions">
                  <button className={`btn btn-ghost vp-dice${rolling ? " is-rolling" : ""}`} onClick={shuffle}>
                    <span aria-hidden="true">⚄</span> Shuffle
                  </button>
                  <button className="btn btn-ghost" onClick={() => onPickDay(day === "saturday" ? "sunday" : "saturday")}>
                    Plan {otherDay}
                  </button>
                  {onNextWeekend && (
                    <button className="btn btn-ghost" onClick={onNextWeekend}>
                      Next weekend →
                    </button>
                  )}
                </div>
              </div>
            )}

            {eventStops.length > 0 && !alreadyAll && (
              <div className={`vp-replace${confirmReplace ? " is-open" : ""}`}>
                {!confirmReplace ? (
                  <button className="vp-link" onClick={() => setConfirmReplace(true)}>
                    ↺ Replace {dayLabel}'s events with this plan…
                  </button>
                ) : (
                  <div className="vp-confirm" role="alertdialog" aria-label="Confirm replace">
                    <b>Swap in this {meta.label} plan?</b>
                    <small>
                      Removes: {replacedTitles.join(", ")}.{" "}
                      {customStops.length > 0 ? "Your own stops stay put." : ""}
                    </small>
                    <div>
                      <button className="btn btn-ghost" onClick={() => setConfirmReplace(false)}>
                        Keep my plan
                      </button>
                      <button
                        className="btn btn-primary"
                        onClick={() => {
                          onReplace(suggestions.map((s) => s.event))
                          setConfirmReplace(false)
                        }}
                      >
                        Yes, replace
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        <small className="vp-footnote">
          Sample listings · ↝ straight-line distance · ⏳ rough travel allowance, not a route time
        </small>
      </div>
    </section>
  )
}
