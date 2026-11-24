import { useState } from "react"
import type { Page } from "@/types"
import type { EventItem } from "@/types"
import { vibes } from "@/data/events"
import { formatLongDate, upcomingWeekend } from "@/lib/dates"
import { pickPlan, weekendDayEvents } from "@/lib/recommend"
import { parseClock } from "@/lib/time"
import { formatMiles, pathMiles, straightLineMiles } from "@/lib/geo"
import { formatDuration } from "@/lib/time"
import { Button } from "@/components/Button"
import { Mascot } from "@/components/Mascot"

export function Generator({
  savePlan,
  navigate,
}: {
  savePlan: (ids: number[]) => void
  navigate: (p: Page) => void
}) {
  const [step, setStep] = useState(0)
  const [vibe, setVibe] = useState("Cozy & Chill ☁")
  const [group, setGroup] = useState("With friends")
  const [budget, setBudget] = useState("Just right · $$")
  const [plan, setPlan] = useState<EventItem[]>([])
  const [loading, setLoading] = useState(false)
  const { saturday } = upcomingWeekend()
  const pool = weekendDayEvents("saturday")
  const maxPrice = budget.includes("$$$") ? 3 : budget.includes("$$") ? 2 : 1
  const generate = () => {
    setLoading(true)
    setPlan(pickPlan(pool, vibe, maxPrice))
    setTimeout(() => {
      setLoading(false)
      setStep(1)
    }, 950)
  }
  const planEvents = plan
  const shuffle = () => setPlan(pickPlan(pool, vibe, maxPrice))
  const swap = (index: number) =>
    setPlan((p) => {
      const others = p.filter((_, i) => i !== index)
      const candidates = pool.filter(
        (e) => !p.some((x) => x.id === e.id) && e.priceLevel <= maxPrice,
      )
      const next = pickPlan(candidates, vibe, maxPrice, 1)[0]
      if (!next) return p
      return [...others, next].sort(
        (a, b) => parseClock(a.time) - parseClock(b.time),
      )
    })
  return (
    <main className="page generator-page">
      <button className="back-link" onClick={() => navigate("discover")}>
        ← Back to explore
      </button>
      {step === 0 ? (
        <section className="generator-form">
          <div className="gen-heading">
            <span className="pixel-star">✦</span>
            <span className="eyebrow">THE WEEKEND ORACLE</span>
            <h1>What's your weekend mood?</h1>
            <p>Tell us a little. We'll make a sample plan that's very you.</p>
          </div>
          <div className="form-card">
            <div className="form-section">
              <span className="number">01</span>
              <div>
                <h3>Pick your main vibe</h3>
                <div className="choice-grid">
                  {vibes.map((v) => (
                    <button
                      key={v}
                      className={vibe === v ? "selected" : ""}
                      onClick={() => setVibe(v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="form-section">
              <span className="number">02</span>
              <div>
                <h3>Who are we adventuring with?</h3>
                <div className="choice-grid compact">
                  {["Just me", "With a date", "With friends", "Family day"].map(
                    (x) => (
                      <button
                        key={x}
                        className={group === x ? "selected" : ""}
                        onClick={() => setGroup(x)}
                      >
                        {x}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </div>
            <div className="form-section">
              <span className="number">03</span>
              <div>
                <h3>Choose a budget</h3>
                <div className="choice-grid compact">
                  {[
                    "Keep it free · $",
                    "Just right · $$",
                    "Treat ourselves · $$$",
                  ].map((x) => (
                    <button
                      key={x}
                      className={budget === x ? "selected" : ""}
                      onClick={() => setBudget(x)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="form-details">
              <label>
                Neighborhoods
                <select>
                  <option>Mission + Hayes Valley</option>
                  <option>North Beach + Chinatown</option>
                  <option>Surprise me</option>
                </select>
              </label>
              <label>
                Available time
                <select>
                  <option>All day Saturday</option>
                  <option>Saturday afternoon</option>
                  <option>All weekend</option>
                </select>
              </label>
              <label>
                Getting around
                <select>
                  <option>Walk + public transit</option>
                  <option>Bike</option>
                  <option>Drive</option>
                </select>
              </label>
            </div>
            <Button
              className="generate-btn"
              onClick={generate}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Mascot state="walk" scale={1} label="Loading" /> Finding tiny adventures...
                </>
              ) : (
                <>
                  Make My Weekend <span>✦</span>
                </>
              )}
            </Button>
          </div>
        </section>
      ) : (
        <section className="generated">
          <div className="gen-heading">
            <span className="eyebrow">YOUR SAMPLE ITINERARY</span>
            <h1>
              A very {vibe.split(" ")[0].toLowerCase()} Saturday <em>✦</em>
            </h1>
            <p>
              {group} · {budget}
            </p>
          </div>
          <div className="generated-layout">
            <div className="generated-list">
              <h2>{formatLongDate(saturday)}</h2>
              {plan.length === 0 && (
                <p>
                  No sample events match this budget on Saturday—try a bigger
                  budget or Surprise Me.
                </p>
              )}
              {plan.map((e, i) => {
                return (
                  <div key={e.id}>
                    {i > 0 && (
                      <div className="route-line">
                        ↓ &nbsp;{" "}
                        {formatMiles(straightLineMiles(planEvents[i - 1], e))}{" "}
                        apart · straight-line
                      </div>
                    )}
                    <article>
                      <span className="gen-time">{e.time}</span>
                      <img src={e.image} alt="" />
                      <div>
                        <small>
                          {e.category} · {e.neighborhood}
                        </small>
                        <h3>{e.title}</h3>
                        <p>
                          {i === 0
                            ? "A gentle start"
                            : i === 1
                              ? "The main adventure"
                              : "A sparkling finale"}
                        </p>
                      </div>
                      <button onClick={() => swap(i)}>Swap</button>
                    </article>
                  </div>
                )
              })}
            </div>
            <aside className="plan-summary">
              <div className="summary-art">
                ✦<span>SF</span>✿
              </div>
              <h3>Your day at a glance</h3>
              <div>
                <span>
                  <b>
                    {formatDuration(
                      planEvents.reduce((m, e) => m + e.durationMins, 0),
                    )}
                  </b>
                  <small>adventure time</small>
                </span>
                <span>
                  <b>{formatMiles(pathMiles(planEvents))}</b>
                  <small>straight-line total</small>
                </span>
              </div>
              <Button
                onClick={() => {
                  savePlan(plan.map((e) => e.id))
                  navigate("planner")
                }}
              >
                Save My Weekend
              </Button>
              <Button variant="secondary" onClick={shuffle}>
                ↻ Shuffle This Plan
              </Button>
              <small>Built with sample recommendation logic</small>
            </aside>
          </div>
        </section>
      )}
    </main>
  )
}
