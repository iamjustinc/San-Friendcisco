import { useMemo, useState } from "react"
import type { EventItem } from "@/types"
import { formatMiles, straightLineMiles } from "@/lib/geo"
import type { Stop } from "@/lib/plan"
import { fits, recommendDay, slotOf, travelBuffer } from "@/lib/recommend"
import { formatDuration, parseClock } from "@/lib/time"
import { VIBES, type VibeId, vibeById } from "@/lib/vibes"
import type { DayForecast } from "@/lib/weather"
import { isRough } from "@/lib/weather"

/**
 * "How should it feel?" — pick a vibe and get a themed, conflict-free
 * itinerary for the selected day that fits around what's already planned.
 */
export function VibePlanner({
  vibe,
  setVibe,
  dateISO,
  dayLabel,
  stops,
  weather,
  onAdd,
  onReplace,
  openEvent,
}: {
  vibe: VibeId
  setVibe: (v: VibeId) => void
  dateISO: string
  dayLabel: string
  stops: Stop[]
  weather?: DayForecast
  onAdd: (events: EventItem[]) => void
  onReplace: (events: EventItem[]) => void
  openEvent: (id: number) => void
}) {
  const [seed, setSeed] = useState(1)
  const [confirmReplace, setConfirmReplace] = useState(false)
  const meta = vibeById(vibe)
  const customStops = stops.filter((s) => !s.event)

  // The vibe's full themed plan for the day, built around the user's own stops.
  const suggestions = useMemo(
    () => recommendDay({ dateISO, vibe, weather, existing: customStops, seed }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateISO, vibe, weather, seed, customStops.map((s) => `${s.key}${s.start}${s.end}`).join()],
  )
  // Which picks can join the current plan without clashing with planned events.
  const eventStops = stops.filter((s) => s.event)
  const plannedIds = new Set(eventStops.map((s) => s.event!.id))
  const clashWith = new Map<number, string>()
  const fitting: EventItem[] = []
  for (const { event } of suggestions) {
    if (plannedIds.has(event.id)) continue
    const blocker = eventStops.find((s) => !fits([{ start: s.start, end: s.end, event: s.event }], slotOf(event)))
    if (blocker) clashWith.set(event.id, blocker.title)
    else if (fits(fitting.map(slotOf).concat(stops.map((s) => ({ start: s.start, end: s.end, event: s.event }))), slotOf(event)))
      fitting.push(event)
  }
  const plannedEvents = stops.filter((s) => s.event).length

  const pick = (v: VibeId) => {
    setVibe(v)
    setConfirmReplace(false)
    if (v === "surprise") setSeed((s) => s + 1)
  }

  return (
    <section
      className="vibe-panel vibe-planner"
      style={{ "--vibe": meta.color, "--vibe-ink": meta.ink } as React.CSSProperties}
    >
      <div>
        <span className="vibe-face" aria-hidden="true">
          {meta.icon}
        </span>
        <div>
          <span className="eyebrow">1. WEEKEND VIBE</span>
          <h3>How should it feel?</h3>
        </div>
      </div>
      <div className="vibe-scroll" role="radiogroup" aria-label="Weekend vibe">
        {VIBES.map((v) => (
          <button
            key={v.id}
            role="radio"
            aria-checked={vibe === v.id}
            className={vibe === v.id ? "active" : ""}
            style={{ "--chip": v.color, "--chip-ink": v.ink } as React.CSSProperties}
            onClick={() => pick(v.id)}
          >
            {v.label} {v.icon}
          </button>
        ))}
      </div>

      <div className="vibe-result" key={`${vibe}-${dateISO}`}>
        <div className="vibe-result-head">
          <div className="vibe-badge" aria-hidden="true">
            {meta.deco.map((d, i) => (
              <span key={i} style={{ animationDelay: `${i * 0.25}s` }}>
                {d}
              </span>
            ))}
          </div>
          <div>
            <span className="eyebrow">
              {meta.label.toUpperCase()} · {dayLabel.toUpperCase()}
            </span>
            <h4>{meta.blurb}</h4>
            <small>
              {weather
                ? isRough(weather.kind)
                  ? `${weather.condition} forecast (${weather.precip ?? "–"}% rain) — leaning indoors.`
                  : `${weather.condition}, ${weather.high}° — mixing in outdoor spots.`
                : "No forecast for this day yet, so weather isn't factored in."}{" "}
              {customStops.length > 0 && "Planned around your own stops."}
            </small>
          </div>
        </div>

        {suggestions.length === 0 ? (
          <p className="vibe-empty">
            Nothing fits this vibe around your own stops on this day. Try another vibe or
            another day.
          </p>
        ) : (
          <ol className="vibe-stops">
            {suggestions.map(({ event: e, reason }, i) => {
              const prev = suggestions[i - 1]?.event
              const clash = clashWith.get(e.id)
              const already = plannedIds.has(e.id)
              return (
                <li key={e.id}>
                  {prev && (
                    <span className="vibe-gap">
                      ↓ {formatMiles(straightLineMiles(prev, e))} apart · ~
                      {travelBuffer(prev, e)} min buffer ·{" "}
                      {formatDuration(parseClock(e.time) - parseClock(prev.time) - prev.durationMins)} free
                    </span>
                  )}
                  <button onClick={() => openEvent(e.id)}>
                    <b className="vibe-time">{e.time}</b>
                    <span className="vibe-icon" style={{ background: e.color }}>
                      {e.icon}
                    </span>
                    <span className="vibe-text">
                      <strong>{e.title}</strong>
                      <small>
                        {e.neighborhood} · {formatDuration(e.durationMins)} · {e.price} ·{" "}
                        {e.setting === "indoor" ? "⌂ indoors" : "✿ outdoors"}
                      </small>
                      <em>{reason}</em>
                      {already && <em className="vibe-tag-ok">✓ already planned</em>}
                      {clash && <em className="vibe-tag-clash">overlaps {clash}</em>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        )}

        <div className="vibe-actions">
          <button className="btn btn-ghost" onClick={() => setSeed((s) => s + 1)}>
            ↻ Shuffle
          </button>
          <button
            className="btn btn-primary"
            disabled={fitting.length === 0}
            onClick={() => onAdd(fitting)}
          >
            {fitting.length === suggestions.length
              ? `+ Add to ${dayLabel}`
              : fitting.length
                ? `+ Add ${fitting.length} that fit`
                : "Nothing new fits"}
          </button>
          {plannedEvents > 0 && suggestions.length > 0 && (
            <button
              className={`btn btn-secondary${confirmReplace ? " is-confirm" : ""}`}
              onClick={() => {
                if (!confirmReplace) return setConfirmReplace(true)
                onReplace(suggestions.map((s) => s.event))
                setConfirmReplace(false)
              }}
            >
              {confirmReplace
                ? `Replace ${plannedEvents} event${plannedEvents === 1 ? "" : "s"}? Tap to confirm`
                : `Replace ${dayLabel}'s events`}
            </button>
          )}
        </div>
        <small className="vibe-footnote">
          Sample listings · buffers are rough straight-line estimates, not route times.
          Your own stops are always kept.
        </small>
      </div>
    </section>
  )
}
