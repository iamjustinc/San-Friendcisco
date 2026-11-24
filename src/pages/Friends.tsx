import { useState } from "react"
import { upcomingEvents } from "@/data/events"
import { weekendDayEvents } from "@/lib/recommend"
import { Button } from "@/components/Button"
import { Icon } from "@/components/Icon"
import { PixelPal } from "@/components/PixelPal"
import { absoluteUrl, copyText } from "@/lib/share"

export function Friends({ notify }: { notify: (m: string) => void }) {
  const people = [
    { n: "Alex", c: "#FFB7CE", s: "Going" },
    { n: "Jamie", c: "#BBDFFF", s: "Maybe" },
    { n: "Noor", c: "#FFE69A", s: "Invite" },
    { n: "Sam", c: "#B8E8D0", s: "Going" },
  ]
  const [statuses, setStatuses] = useState<Record<string, string>>(
    Object.fromEntries(people.map((p) => [p.n, p.s])),
  )
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteNote, setInviteNote] = useState("")
  const sendInvite = () => {
    const body = `${inviteNote || "Come make weekend magic with me!"}\n\n${absoluteUrl("/weekend")}`
    window.location.href = `mailto:${encodeURIComponent(inviteEmail)}?subject=${encodeURIComponent("A little San Friendcisco adventure")}&body=${encodeURIComponent(body)}`
    setInviteOpen(false)
    notify("Opening your email app with the invite…")
  }
  return (
    <main className="page friends-page">
      <section className="friends-hero">
        <div>
          <span className="eyebrow">YOUR FAVORITE PEOPLE</span>
          <h1>
            Better together <em>♡</em>
          </h1>
          <p>Dream up little adventures, send them around, and see who’s in.</p>
        </div>
        <Button onClick={() => setInviteOpen(true)}>+ Invite a Friend</Button>
        <PixelPal kind="friend" />
      </section>
      <div className="invite-banner">
        <span className="mail-art">✉</span>
        <div>
          <span className="eyebrow">A LITTLE LOVE NOTE</span>
          <h3>Alex invited you to a Saturday adventure!</h3>
          <p>Picnic, pottery, and a tiny dance floor? Say less.</p>
        </div>
        <div>
          <Button
            onClick={() => notify("You're going—Alex will be delighted!")}
          >
            I'm in!
          </Button>
          <Button variant="ghost" onClick={() => notify("Saved for later")}>
            Maybe
          </Button>
        </div>
      </div>
      <section className="social-grid">
        <div className="shared-plan">
          <div className="section-heading">
            <div>
              <span className="eyebrow">SHARED PLAN</span>
              <h2>Saturday with the crew</h2>
            </div>
            <div className="avatar-stack">
              <span>A</span>
              <span>J</span>
              <span>M</span>
              <span>+2</span>
            </div>
          </div>
          <div className="shared-route">
            {(weekendDayEvents("saturday").length >= 3
              ? weekendDayEvents("saturday")
              : upcomingEvents
            )
              .slice(0, 3)
              .map((e, i) => (
              <article key={e.id}>
                <b>{e.time.replace(" ", "\u00a0")}</b>
                <img src={e.image} alt="" />
                <div>
                  <h3>{e.title}</h3>
                  <p>{e.neighborhood}</p>
                </div>
                <span>{i === 0 ? "♡" : i === 1 ? "✿" : "♫"}</span>
              </article>
            ))}
          </div>
          <div className="reaction-row">
            <span>Love it! ♡ 3</span>
            <span>Perfect ✦ 2</span>
            <button onClick={() => notify("Reaction added!")}>+ React</button>
          </div>
        </div>
        <aside className="friend-list">
          <div className="section-heading">
            <h2>Adventure crew</h2>
            <button onClick={() => setInviteOpen(true)}>+ Add</button>
          </div>
          {people.map((p) => (
            <div className="friend-row" key={p.n}>
              <span className="friend-avatar" style={{ background: p.c }}>
                {p.n[0]}
              </span>
              <div>
                <b>{p.n}</b>
                <small>
                  {p.n === "Alex" ? "Weekend bestie" : "2 mutual plans"}
                </small>
              </div>
              <button
                className={statuses[p.n].toLowerCase()}
                onClick={() =>
                  setStatuses((s) => ({
                    ...s,
                    [p.n]: s[p.n] === "Going" ? "Maybe" : "Going",
                  }))
                }
              >
                {statuses[p.n]}
              </button>
            </div>
          ))}
          <button
            className="copy-link"
            onClick={async () =>
              notify(
                (await copyText(absoluteUrl("/friends")))
                  ? "Link copied! (Shared plans sync in a later update.)"
                  : "Couldn't reach your clipboard",
              )
            }
          >
            <Icon name="share" />
            <span>
              <b>Share this plan</b>
              <small>Copies a link to this page</small>
            </span>
            <b>Copy</b>
          </button>
        </aside>
      </section>
      {inviteOpen && (
        <div className="modal-backdrop" onClick={() => setInviteOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setInviteOpen(false)}
            >
              <Icon name="close" />
            </button>
            <span className="modal-art">💌</span>
            <h2>Invite someone lovely</h2>
            <p>Send a tiny adventure their way.</p>
            <label>
              Friend's email
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="friend@example.com"
              />
            </label>
            <textarea
              value={inviteNote}
              onChange={(e) => setInviteNote(e.target.value)}
              placeholder="Come make weekend magic with me!"
            />
            <Button
              onClick={sendInvite}
            >
              Write Invitation Email
            </Button>
          </div>
        </div>
      )}
    </main>
  )
}
