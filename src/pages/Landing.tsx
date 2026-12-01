import type { Page } from "@/types"
import { upcomingEvents } from "@/data/events"
import { rangeFor } from "@/lib/dates"
import { Button } from "@/components/Button"
import { CityWorld } from "@/components/CityWorld"
import { Icon } from "@/components/Icon"
import { Logo } from "@/components/Logo"
import { CityBulletin, UrgentBanner } from "@/components/CityBulletin"
import { useNotices } from "@/lib/api"
import { Link } from "react-router-dom"

export function Landing({
  navigate,
  openEvent,
}: {
  navigate: (p: Page) => void
  openEvent: (id: number) => void
}) {
  const [from, to] = rangeFor("This Weekend")
  const weekend = upcomingEvents.filter(
    (e) => e.dateISO >= from && e.dateISO <= to,
  )
  const previews = (weekend.length >= 3 ? weekend : upcomingEvents).slice(0, 3)
  const { notices, error } = useNotices()
  return (
    <main className="landing">
      <UrgentBanner notices={notices} />
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <i>✦</i> YOUR CITY, BUT CUTER
          </span>
          <h1>
            Your weekend
            <br />
            just got <em>cuter.</em> <span>✿</span>
          </h1>
          <p>
            Discover hidden gems, make little adventures, and explore San
            Francisco with your favorite people.
          </p>
          <div className="hero-actions">
            <Button onClick={() => navigate("discover")}>
              Let's Explore! <Icon name="arrow" />
            </Button>
            <Button variant="secondary" onClick={() => navigate("generator")}>
              Plan My Weekend
            </Button>
          </div>
          <div className="social-proof">
            <div className="avatar-stack">
              <span>A</span>
              <span>J</span>
              <span>M</span>
            </div>
            <div>
              <b>1,200+ little adventures</b>
              <small>planned this month</small>
            </div>
          </div>
        </div>
        <CityWorld />
      </section>
      <CityBulletin notices={notices} error={error} />
      <section className="benefits">
        <div>
          <span className="benefit-icon pink">⌕</span>
          <h3>Find your kind of fun</h3>
          <p>
            From tiny art shows to sunny park picnics, discover plans that feel
            like you.
          </p>
        </div>
        <div>
          <span className="benefit-icon yellow">▦</span>
          <h3>Make weekend magic</h3>
          <p>
            Mix, match, and build a just-right itinerary—without the group chat
            chaos.
          </p>
        </div>
        <div>
          <span className="benefit-icon mint">♡</span>
          <h3>Better with your people</h3>
          <p>
            Share a plan, invite your favorites, and turn maybes into memories.
          </p>
        </div>
      </section>
      <section className="home-preview">
        <div className="section-heading">
          <div>
            <span className="eyebrow">THIS WEEKEND IN SF</span>
            <h2>Little adventures are calling</h2>
          </div>
          <button onClick={() => navigate("discover")}>
            See all happenings <Icon name="arrow" />
          </button>
        </div>
        <div className="preview-row">
          {previews.map((event, i) => (
            <button
              key={event.id}
              className={`preview-card pc-${i}`}
              onClick={() => openEvent(event.id)}
            >
              <img src={event.image} alt="" />
              <span style={{ background: event.color }}>
                {event.icon} {event.category}
              </span>
              <h3>{event.title}</h3>
              <p>
                {event.date} · {event.neighborhood}
              </p>
            </button>
          ))}
        </div>
      </section>
      <footer>
        <Logo onClick={() => scrollTo({ top: 0, behavior: "smooth" })} />
        <p>Your city. Your people. Your next adventure.</p>
        <span>
          Made with ♡ in San Francisco · <Link to="/staff">City staff</Link>
        </span>
      </footer>
    </main>
  )
}
