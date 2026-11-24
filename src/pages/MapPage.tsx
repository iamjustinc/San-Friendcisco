import { useMemo, useState } from "react"
import { upcomingEvents } from "@/data/events"
import { Icon } from "@/components/Icon"
import { Mascot } from "@/components/Mascot"
import { SFMap } from "@/components/LazySFMap"
import { DATE_FILTERS, type DateFilter } from "@/lib/dates"
import { filterEvents } from "@/lib/filterEvents"
import { ORIGIN } from "@/lib/geo"

export function MapPage({ openEvent }: { openEvent: (id: number) => void }) {
  const [query, setQuery] = useState("")
  const [date, setDate] = useState<DateFilter>("This Weekend")
  const [selectedId, setSelectedId] = useState<number | undefined>()

  const visible = useMemo(
    () => filterEvents(upcomingEvents, { query, date }),
    [query, date],
  )
  const selected = visible.find((e) => e.id === selectedId)

  const pickDate = (d: DateFilter) => {
    setDate(d)
    setSelectedId(undefined)
  }

  return (
    <main className="map-page">
      <div className="map-sidebar">
        <span className="eyebrow">EXPLORE THE CITY</span>
        <h1>
          Wander this way <em>✦</em>
        </h1>
        <label className="searchbox">
          <Icon name="search" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelectedId(undefined)
            }}
            placeholder="Search events or neighborhoods..."
            aria-label="Search events on the map"
          />
        </label>
        <div className="map-date-chips" role="group" aria-label="When">
          {DATE_FILTERS.map((d) => (
            <button
              key={d}
              className={date === d ? "active" : ""}
              onClick={() => pickDate(d)}
            >
              {d}
            </button>
          ))}
        </div>
        <p>
          <b>
            {visible.length} sample adventure{visible.length === 1 ? "" : "s"}
          </b>{" "}
          · distances from {ORIGIN.label}
        </p>
        <div className="map-list">
          {visible.map((e) => (
            <button
              key={e.id}
              className={selectedId === e.id ? "active" : ""}
              onClick={() =>
                selectedId === e.id ? openEvent(e.id) : setSelectedId(e.id)
              }
              aria-pressed={selectedId === e.id}
            >
              <img src={e.image} alt="" />
              <div>
                <small>
                  {e.category} · {e.distance}
                </small>
                <b>{e.title}</b>
                <span>
                  {e.date} · {e.time} · {e.neighborhood}
                </span>
              </div>
            </button>
          ))}
          {visible.length === 0 && (
            <div className="map-empty">
              <Mascot state="think" mood="curious" scale={2} />
              <b>No adventures here yet</b>
              <small>Try another day or a different search.</small>
            </div>
          )}
        </div>
      </div>
      <div className="map-canvas">
        <SFMap
          events={visible}
          selectedId={selected?.id}
          onSelect={setSelectedId}
        />
        {selected && (
          <div className="map-card-mobile" key={selected.id}>
            <img src={selected.image} alt="" />
            <div>
              <small>
                {selected.icon} {selected.category} · {selected.date}
              </small>
              <h3>{selected.title}</h3>
              <p>
                {selected.time} · {selected.neighborhood} · {selected.distance}
              </p>
            </div>
            <button
              onClick={() => openEvent(selected.id)}
              aria-label={`Open ${selected.title}`}
            >
              →
            </button>
            <button
              className="map-card-close"
              onClick={() => setSelectedId(undefined)}
              aria-label="Close preview"
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        )}
        <div className="map-label">SAMPLE EVENTS · REAL MAP · STRAIGHT-LINE DISTANCES</div>
      </div>
    </main>
  )
}
