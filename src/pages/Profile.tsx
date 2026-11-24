import type { Page } from "@/types"
import { events, photos } from "@/data/events"
import { Button } from "@/components/Button"
import { Mascot } from "@/components/Mascot"

export function Profile({
  saved,
  openEvent,
  navigate,
}: {
  saved: number[]
  openEvent: (id: number) => void
  navigate: (p: Page) => void
}) {
  return (
    <main className="page profile-page">
      <section className="profile-card">
        <div className="profile-pattern">✦ · ✿ · ♡ · ✦ · ✿</div>
        <div className="avatar big">
          M<span>✦</span>
        </div>
        <div>
          <span className="eyebrow">CITY WANDERER · LVL 08</span>
          <h1>Maya's little corner</h1>
          <p>
            Always chasing good light, tiny cafés, and a perfect park blanket
            spot.
          </p>
          <div className="profile-stats">
            <span>
              <b>{saved.length}</b>
              <small>Saved</small>
            </span>
            <span>
              <b>12</b>
              <small>Adventures</small>
            </span>
            <span>
              <b>8</b>
              <small>Friends</small>
            </span>
          </div>
        </div>
        <Button variant="secondary" onClick={() => navigate("generator")}>
          Edit my vibe
        </Button>
      </section>
      <section className="scrapbook-grid">
        <div className="saved-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">PINNED FOR LATER</span>
              <h2>Saved adventures</h2>
            </div>
            <button onClick={() => navigate("discover")}>Find more →</button>
          </div>
          {saved.length ? (
            <div className="saved-strip">
              {saved.map((id) => {
                const e = events.find((x) => x.id === id)!
                return (
                  <button onClick={() => openEvent(id)} key={id}>
                    <img src={e.image} alt="" />
                    <span style={{ background: e.color }}>{e.icon}</span>
                    <b>{e.title}</b>
                    <small>{e.date}</small>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="saved-empty">
              <Mascot state="wave" once scale={2} />
              <div>
                <h3>Your keepsake box is empty</h3>
                <p>Heart an event and it’ll wait right here.</p>
              </div>
              <Button onClick={() => navigate("discover")}>Go exploring</Button>
            </div>
          )}
          <div className="past-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">FROM THE SCRAPBOOK</span>
                <h2>Past adventures</h2>
              </div>
            </div>
            <div className="polaroids">
              <div>
                <img src={photos.park} alt="" />
                <b>Park day perfection</b>
                <small>MAY 24 · WITH ALEX</small>
              </div>
              <div>
                <img src={photos.cafe} alt="" />
                <b>Tiny treats, big joy</b>
                <small>MAY 11 · HAYES VALLEY</small>
              </div>
              <div>
                <img src={photos.jazz} alt="" />
                <b>Stayed for the encore</b>
                <small>APR 28 · MISSION</small>
              </div>
            </div>
          </div>
        </div>
        <aside className="profile-side">
          <div className="achievement-card">
            <span className="eyebrow">STICKER BOOK</span>
            <h2>Tiny achievements</h2>
            {[
              ["✦", "Weekend Explorer", "Plan 5 weekends"],
              ["⌖", "Hidden Gem Hunter", "Found 4 secret spots"],
              ["♡", "Foodie Friend", "Shared 6 tasty finds"],
              ["♧", "City Wanderer", "Visited 8 neighborhoods"],
            ].map((a, i) => (
              <div key={a[1]} className={i === 3 ? "locked" : ""}>
                <span>{a[0]}</span>
                <p>
                  <b>{a[1]}</b>
                  <small>{a[2]}</small>
                </p>
                {i < 3 && <i>✓</i>}
              </div>
            ))}
          </div>
          <div className="favorite-hoods">
            <span className="eyebrow">FAVORITE NEIGHBORHOODS</span>
            <div>
              <b>Mission</b>
              <b>Hayes Valley</b>
              <b>North Beach</b>
            </div>
          </div>
        </aside>
      </section>
    </main>
  )
}
