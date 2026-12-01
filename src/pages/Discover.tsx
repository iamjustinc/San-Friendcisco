import { useState } from "react"
import type { Page } from "@/types"
import { CATEGORY_STYLE, categories, events } from "@/data/events"
import { DATE_FILTERS, type DateFilter, captionFor } from "@/lib/dates"
import { SORT_KEYS, type SortKey, filterEvents } from "@/lib/filterEvents"
import { Button } from "@/components/Button"
import { EventCard } from "@/components/EventCard"
import { Icon } from "@/components/Icon"
import { Mascot } from "@/components/Mascot"
import { CityBulletin, UrgentBanner } from "@/components/CityBulletin"
import { useNotices } from "@/lib/api"
import { ORIGIN } from "@/lib/geo"
import { toISODate } from "@/lib/dates"
import { forecastFor, useForecast } from "@/lib/weather"

export function Discover({
  saved,
  plannedIds,
  toggleSave,
  addToPlan,
  openEvent,
  navigate,
}: {
  saved: number[]
  plannedIds: number[]
  toggleSave: (id: number) => void
  addToPlan: (id: number) => void
  openEvent: (id: number) => void
  navigate: (p: Page) => void
}) {
  const [query, setQuery] = useState("")
  const forecast = useForecast()
  const { notices, error: noticeError } = useNotices()
  const today = forecastFor(forecast, toISODate(new Date()))
  const [category, setCategory] = useState<string>("All")
  const [date, setDate] = useState<DateFilter>("This Weekend")
  const [sort, setSort] = useState<SortKey>("Soonest")
  const filtered = filterEvents(events, { query, category, date, sort })
  const nextSort = () =>
    setSort((s) => SORT_KEYS[(SORT_KEYS.indexOf(s) + 1) % SORT_KEYS.length])
  const inPlan = plannedIds
  return (
    <main className="page discover-page">
      <UrgentBanner notices={notices} />
      <section className="discover-intro">
        <div>
          <span className="eyebrow">
            HI, MAYA! <i>✿</i>
          </span>
          <h1>
            What's happening
            <br />
            in the city? <em>✦</em>
          </h1>
        </div>
        <div className="weather-card">
          <span>{today?.icon ?? "☀"}</span>
          <div>
            <b>
              {today
                ? `${today.high}° & ${today.condition.toLowerCase()}`
                : forecast.status === "loading"
                  ? "Checking the sky…"
                  : "Weather unavailable"}
            </b>
            <small>{today ? `Today in SF · ☂ ${today.precip ?? "–"}%` : "Live forecast by Open-Meteo"}</small>
          </div>
        </div>
        <span className="intro-mascot">
          <Mascot state="wave" once scale={3} label="Pip, the San Friendcisco explorer, waving hello" />
        </span>
      </section>
      <div className="mobile-sf-scene" aria-hidden="true">
        <span className="mobile-sun">⌣</span>
        <span className="mobile-cloud">·ᴗ·</span>
        <div className="mobile-bridge">
          <i />
          <i />
        </div>
        <div className="mobile-houses">
          <i />
          <i />
          <i />
          <i />
        </div>
        <span className="mobile-cable">▣</span>
        <b>WEEKEND MODE: ON</b>
      </div>
      <div className="search-row">
        <label className="searchbox">
          <Icon name="search" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find your next little adventure..."
          />
          <kbd>⌘ K</kbd>
        </label>
        <button className="location">
          <Icon name="pin" /> San Francisco <span>⌄</span>
        </button>
      </div>
      <div className="date-tabs">
        {DATE_FILTERS.map((d) => (
          <button
            className={date === d ? "active" : ""}
            onClick={() => setDate(d)}
            key={d}
          >
            {d === "This Weekend" && <span>✦ </span>}
            {d}
            <small>{captionFor(d)}</small>
          </button>
        ))}
      </div>
      <div className="filter-wrap">
        <div className="category-scroll">
          {categories.map((c) => (
            <button
              className={category === c ? "active" : ""}
              onClick={() => setCategory(c)}
              key={c}
            >
              {c !== "All" && (
                <span>{CATEGORY_STYLE[c as keyof typeof CATEGORY_STYLE].icon}</span>
              )}
              {c}
            </button>
          ))}
        </div>
      </div>
      <CityBulletin notices={notices} error={noticeError} compact />
      <div className="results-head">
        <div>
          <span className="mobile-nearby-label">
            <Icon name="pin" size={13} /> NEAR YOU · DISTANCES ESTIMATED
          </span>
          <h2>
            {category !== "All"
              ? category
              : date === "This Weekend"
                ? "Made for your weekend"
                : date === "Anytime"
                  ? "Coming up in the city"
                  : `${date}'s little adventures`}
          </h2>
          <p>
            <b>{filtered.length} sample adventures</b> · Demo listings, not live
            verified · Distances are straight-line from {ORIGIN.label}
          </p>
        </div>
        <div className="view-controls">
          <button onClick={nextSort} aria-label={`Sort: ${sort}. Click to change`}>
            ↕ {sort}
          </button>
          <button className="active">
            <Icon name="grid" />
          </button>
          <button onClick={() => navigate("map")}>
            <Icon name="map" />
          </button>
        </div>
      </div>
      {filtered.length ? (
        <div className="event-grid">
          {filtered.map((e) => (
            <EventCard
              key={e.id}
              event={e}
              saved={saved.includes(e.id)}
              inPlan={inPlan.includes(e.id)}
              onSave={() => toggleSave(e.id)}
              onAdd={() => addToPlan(e.id)}
              onOpen={() => openEvent(e.id)}
            />
          ))}
        </div>
      ) : (
        <div className="empty">
          <Mascot state="think" mood="curious" scale={4} />
          <h2>No tiny adventures found</h2>
          <p>Try another day, neighborhood, or category.</p>
          <Button
            onClick={() => {
              setQuery("")
              setCategory("All")
              setDate("Anytime")
            }}
          >
            Clear filters
          </Button>
        </div>
      )}
    </main>
  )
}
