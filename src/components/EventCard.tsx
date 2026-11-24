import type { EventItem } from "@/types"
import { Icon } from "./Icon"

export function EventCard({
  event,
  saved,
  inPlan,
  onSave,
  onAdd,
  onOpen,
}: {
  event: EventItem
  saved: boolean
  inPlan: boolean
  onSave: () => void
  onAdd: () => void
  onOpen: () => void
}) {
  return (
    <article className="event-card">
      <span className="collectible-rank">SF · {String(event.id).padStart(2, "0")}</span>
      <button
        className={`heart ${saved ? "saved" : ""}`}
        onClick={onSave}
        aria-label={saved ? "Unsave event" : "Save event"}
      >
        <Icon name="heart" />
      </button>
      <button className="event-image" onClick={onOpen}>
        <img src={event.image} alt="" />
        <span className="category-sticker" style={{ background: event.color }}>
          {event.icon} {event.category}
        </span>
        <span className="price">{event.price}</span>
      </button>
      <div className="event-content">
        <p className="event-date">
          {event.date} · {event.time}
        </p>
        <button onClick={onOpen}>
          <h3>{event.title}</h3>
        </button>
        <p className="event-place">
          <Icon name="pin" size={16} /> {event.neighborhood}
          <span>•</span>
          <b>{event.distance}</b>
        </p>
        <button className={`add-link ${inPlan ? "added" : ""}`} onClick={onAdd}>
          {inPlan ? "Added to Weekend ✓" : "Add to Weekend"}
          <span>{inPlan ? "♡" : "+"}</span>
        </button>
      </div>
    </article>
  )
}
