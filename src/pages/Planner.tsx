import { useState } from "react"
import type { Day, Page, Schedule } from "@/types"
import { eventById, vibes } from "@/data/events"
import { formatMiles, straightLineMiles } from "@/lib/geo"
import { copyText } from "@/lib/share"
import { formatRange, upcomingWeekend } from "@/lib/dates"
import { findOverlaps, formatDuration } from "@/lib/time"
import { Button } from "@/components/Button"
import { Icon } from "@/components/Icon"
import { PixelPal } from "@/components/PixelPal"

export function Planner({
  schedule,
  setSchedule,
  openEvent,
  navigate,
  notify,
}: {
  schedule: Schedule
  setSchedule: React.Dispatch<React.SetStateAction<Schedule>>
  openEvent: (id: number) => void
  navigate: (p: Page) => void
  notify: (m: string) => void
}) {
  const [day, setDay] = useState<Day>("saturday")
  const [vibe, setVibe] = useState(vibes[0])
  const weekend = upcomingWeekend()
  const ids = schedule[day]
  const dayEvents = ids.map((id) => eventById(id)).filter((e) => e !== undefined)
  const overlaps = findOverlaps(dayEvents)
  const sharePlan = async () => {
    const lines = (["saturday", "sunday"] as Day[]).flatMap((d) => [
      `${d[0].toUpperCase()}${d.slice(1)}:`,
      ...schedule[d]
        .map((id) => eventById(id))
        .filter((e) => e !== undefined)
        .map((e) => `  ${e.time} · ${e.title} (${e.neighborhood})`),
    ])
    const ok = await copyText(
      `My San Friendcisco weekend (sample listings)\n${lines.join("\n")}`,
    )
    notify(ok ? "Weekend plan copied—paste it anywhere!" : "Couldn't reach your clipboard")
  }
  const remove = (id: number) =>
    setSchedule((s) => ({ ...s, [day]: s[day].filter((x) => x !== id) }))
  const move = (from: number, to: number) => {
    setSchedule((s) => {
      const next = [...s[day]]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      return { ...s, [day]: next }
    })
  }
  return (
    <main className="page planner-page">
      <section className="planner-title">
        <div>
          <span className="eyebrow">
            MY WEEKEND · {formatRange(weekend.saturday, weekend.sunday).toUpperCase()}
          </span>
          <h1>
            Let's make weekend magic! <em>✦</em>
          </h1>
          <p>Drag, shuffle, and make it all feel just right.</p>
        </div>
        <div className="planner-actions">
          <PixelPal kind="artist" />
          <Button
            variant="secondary"
            onClick={sharePlan}
            className="share-btn"
          >
            <Icon name="share" /> Share
          </Button>
          <Button
            onClick={() => notify("Saved on this device—future you says thanks!")}
          >
            Save Plan
          </Button>
        </div>
      </section>
      <section className="vibe-panel">
        <div>
          <span className="vibe-face">⌣</span>
          <div>
            <span className="eyebrow">WEEKEND VIBE</span>
            <h3>How should it feel?</h3>
          </div>
        </div>
        <div className="vibe-scroll">
          {vibes.map((v) => (
            <button
              key={v}
              className={vibe === v ? "active" : ""}
              onClick={() => setVibe(v)}
            >
              {v}
            </button>
          ))}
        </div>
      </section>
      <div className="planner-grid">
        <section>
          <div className="day-tabs">
            <button
              className={day === "saturday" ? "active" : ""}
              onClick={() => setDay("saturday")}
            >
              <span>SAT</span>
              <b>Saturday</b>
              <small>{schedule.saturday.length} adventures</small>
            </button>
            <button
              className={day === "sunday" ? "active" : ""}
              onClick={() => setDay("sunday")}
            >
              <span>SUN</span>
              <b>Sunday</b>
              <small>{schedule.sunday.length} adventures</small>
            </button>
          </div>
          <div className="timeline">
            {ids.length === 0 ? (
              <div className="timeline-empty">
                <span>☁</span>
                <h3>A whole day of possibility</h3>
                <p>Add a tiny adventure to start your story.</p>
                <Button onClick={() => navigate("discover")}>
                  Find something fun
                </Button>
              </div>
            ) : (
              dayEvents.map((event, index) => {
                const id = event.id
                const prev = dayEvents[index - 1]
                return (
                  <div key={id}>
                    {index > 0 && (
                      <div className="travel-time">
                        <span>↓</span>
                        <b>{formatMiles(straightLineMiles(prev, event))} apart</b>
                        <small>straight-line · route time not connected yet</small>
                      </div>
                    )}
                    <div
                      className="timeline-item"
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData("index", String(index))
                      }
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) =>
                        move(Number(e.dataTransfer.getData("index")), index)
                      }
                    >
                      <div className="time">
                        <b>{event.time}</b>
                        <small>{formatDuration(event.durationMins)}</small>
                      </div>
                      <article
                        style={
                          { "--card-color": event.color } as React.CSSProperties
                        }
                      >
                        <span className="drag">⠿</span>
                        <img src={event.image} alt="" />
                        <button onClick={() => openEvent(id)}>
                          <small>{event.category}</small>
                          <h3>{event.title}</h3>
                          <p>
                            <Icon name="pin" size={14} /> {event.neighborhood}
                          </p>
                        </button>
                        <button
                          className="remove"
                          onClick={() => remove(id)}
                          aria-label="Remove"
                        >
                          <Icon name="close" size={17} />
                        </button>
                      </article>
                    </div>
                  </div>
                )
              })
            )}
            {dayEvents.length > 1 && (
              <div className="conflict-note">
                <span>{overlaps.length ? "!" : "✦"}</span>
                <div>
                  <b>
                    {overlaps.length
                      ? `Heads up: ${overlaps[0][0].title} overlaps ${overlaps[0][1].title}`
                      : "No time overlaps—your timing looks lovely!"}
                  </b>
                  <small>
                    Based on sample start times and durations; travel time isn't
                    included yet.
                  </small>
                </div>
              </div>
            )}
            <button className="add-slot" onClick={() => navigate("discover")}>
              + Add another adventure
            </button>
          </div>
        </section>
        <aside className="weekend-progress">
          <div className="progress-art">
            <span>☀</span>
            <div className="tiny-city">
              ▥ ▦ ▤ <i>▰</i>
            </div>
            <b>{ids.length >= 3 ? "✦ COMPLETE ✦" : `${ids.length}/3 PLANS`}</b>
          </div>
          <h3>
            {ids.length >= 3
              ? "Weekend magic unlocked!"
              : "Your weekend is blooming"}
          </h3>
          <p>
            {ids.length >= 3
              ? "That is one very cute day."
              : `Add ${3 - Math.min(ids.length, 3)} more adventure${
                  ids.length === 2 ? "" : "s"
                } to fill your day.`}
          </p>
          <div className="progress">
            <i style={{ width: `${Math.min((ids.length / 3) * 100, 100)}%` }} />
          </div>
          <Button variant="secondary" onClick={() => navigate("generator")}>
            Need inspiration? <span>→</span>
          </Button>
        </aside>
      </div>
    </main>
  )
}
