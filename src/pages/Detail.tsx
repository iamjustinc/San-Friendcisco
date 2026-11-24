import type { EventItem, Page } from "@/types"
import { upcomingEvents } from "@/data/events"
import { straightLineMiles } from "@/lib/geo"
import { SFMap } from "@/components/LazySFMap"
import { Button } from "@/components/Button"
import { Icon } from "@/components/Icon"
import { ORIGIN, distanceFromOrigin, formatMiles } from "@/lib/geo"
import { absoluteUrl, copyText } from "@/lib/share"
import { formatDuration } from "@/lib/time"
import { eventPath } from "@/routes"

export function Detail({
  event,
  saved,
  inPlan,
  toggleSave,
  addToPlan,
  navigate,
  notify,
  openEvent,
}: {
  event: EventItem
  saved: boolean
  inPlan: boolean
  toggleSave: () => void
  addToPlan: () => void
  navigate: (p: Page) => void
  notify: (m: string) => void
  openEvent: (id: number) => void
}) {
  const nearby = upcomingEvents
    .filter((e) => e.id !== event.id)
    .sort((a, b) => straightLineMiles(event, a) - straightLineMiles(event, b))
    .slice(0, 3)
  return (
    <main className="page detail-page">
      <button className="back-link" onClick={() => navigate("discover")}>
        ← Back to adventures
      </button>
      <section className="detail-hero">
        <img src={event.image} alt="" />
        <div className="detail-float">
          <span style={{ background: event.color }}>
            {event.icon} {event.category}
          </span>
          <h1>{event.title}</h1>
          <p>{event.description}</p>
        </div>
        <button
          className={`heart detail-heart ${saved ? "saved" : ""}`}
          onClick={toggleSave}
        >
          <Icon name="heart" />
        </button>
      </section>
      {inPlan && (
        <div className="unlock-banner">
          <span>✦</span>
          <div>
            <b>Adventure unlocked!</b>
            <small>This cutie is waiting in your weekend plan.</small>
          </div>
          <button onClick={() => navigate("planner")}>See my weekend →</button>
        </div>
      )}
      <section className="detail-layout">
        <div className="detail-main">
          <div className="fact-row">
            <div>
              <span>▦</span>
              <b>{event.date}</b>
              <small>{event.time} · about {formatDuration(event.durationMins)}</small>
            </div>
            <div>
              <span>⌖</span>
              <b>{event.neighborhood}</b>
              <small>
                {formatMiles(distanceFromOrigin(event))} from {ORIGIN.label} ·
                straight-line
              </small>
            </div>
            <div>
              <span>◒</span>
              <b>{event.price}</b>
              <small>Per person</small>
            </div>
          </div>
          <h2>About this little adventure</h2>
          <p>
            {event.description} Come exactly as you are—this sample experience
            is designed to make trying something new feel easy, warm, and
            genuinely fun.
          </p>
          <div className="map-mini">
            <SFMap
              variant="mini"
              events={[event, ...nearby]}
              selectedId={event.id}
              onSelect={(id) => id !== event.id && openEvent(id)}
            />
            <div className="map-mini-caption">
              <b>{event.venue}</b>
              <small>{event.neighborhood} · approximate sample location</small>
            </div>
          </div>
          <h2>Getting there</h2>
          <div className="travel-row">
            {[
              ["Walk", "♧"],
              ["Transit", "▣"],
              ["Drive", "◇"],
            ].map((x, i) => (
              <button className={i === 1 ? "active" : ""} key={x[0]}>
                <span>{x[1]}</span>
                <b>{x[0]}</b>
                <small>Route time coming soon</small>
              </button>
            ))}
          </div>
        </div>
        <aside className="detail-book">
          <span className="eyebrow">YOUR NEXT ADVENTURE?</span>
          <h3>{event.title}</h3>
          <p>
            {event.date} · {event.time}
          </p>
          <Button onClick={addToPlan}>
            {inPlan ? "Added to My Weekend ✓" : "Add to My Weekend"}
          </Button>
          <Button variant="secondary" onClick={toggleSave}>
            <Icon name="heart" /> {saved ? "Saved" : "Save Event"}
          </Button>
          <button
            className="share-text"
            onClick={async () =>
              notify(
                (await copyText(absoluteUrl(eventPath(event.id))))
                  ? "Share link copied—send the fun!"
                  : "Couldn't reach your clipboard",
              )
            }
          >
            <Icon name="share" /> Share with Friends
          </button>
          <small>Sample listing · details are illustrative</small>
        </aside>
      </section>
      <section className="nearby">
        <span className="eyebrow">WHILE YOU'RE NEARBY</span>
        <h2>Keep the adventure going</h2>
        <div className="preview-row">
          {nearby
            .map((e) => (
              <button
                key={e.id}
                className="mini-event"
                onClick={() => openEvent(e.id)}
              >
                <img src={e.image} alt="" />
                <div>
                  <b>{e.title}</b>
                  <small>
                    {formatMiles(straightLineMiles(event, e))} from here ·{" "}
                    {e.date}
                  </small>
                </div>
              </button>
            ))}
        </div>
      </section>
    </main>
  )
}
