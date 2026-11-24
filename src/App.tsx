import { useEffect, useMemo, useState } from "react"

type Page = "home" | "discover" | "detail" | "planner" | "generator" | "friends" | "map" | "profile"
type EventItem = {
  id: number
  title: string
  date: string
  time: string
  neighborhood: string
  distance: string
  price: string
  category: string
  icon: string
  color: string
  image: string
  description: string
}

const photos = {
  park: "https://images.unsplash.com/photo-1785430914219-fb69a1959396?auto=format&fit=crop&w=1200&q=85",
  cafe: "https://images.unsplash.com/photo-1533068442674-af3f592ce2c7?auto=format&fit=crop&w=1200&q=85",
  jazz: "https://images.unsplash.com/photo-1590759723450-1cd421d8fdb9?auto=format&fit=crop&w=1200&q=85",
  bike: "https://images.unsplash.com/photo-1793165533902-dbdf8ea307eb?auto=format&fit=crop&w=1200&q=85",
  city: "https://images.unsplash.com/photo-1767755569525-d62c1e5422e6?auto=format&fit=crop&w=1200&q=85",
  bridge:
    "https://images.unsplash.com/photo-1779812208201-ae631b5f6ba9?auto=format&fit=crop&w=1200&q=85",
  sf: "https://images.unsplash.com/photo-1536644210562-b8adbbb6d2d7?auto=format&fit=crop&w=1200&q=85",
  street:
    "https://images.unsplash.com/photo-1690278289646-7e3a83eb198c?auto=format&fit=crop&w=1200&q=85",
}

const events: EventItem[] = [
  {
    id: 1,
    title: "Sunset Picnic at Dolores Park",
    date: "Sat, Jun 14",
    time: "3:00 PM",
    neighborhood: "Mission District",
    distance: "~1.2 mi away",
    price: "Free",
    category: "Outdoors",
    icon: "✿",
    color: "#B8E8D0",
    image: photos.park,
    description:
      "Pack a blanket and watch the city glow with a cozy community picnic, acoustic tunes, and spectacular skyline views.",
  },
  {
    id: 2,
    title: "Matcha & Makers Market",
    date: "Sat, Jun 14",
    time: "11:00 AM",
    neighborhood: "Hayes Valley",
    distance: "~0.8 mi away",
    price: "$",
    category: "Markets",
    icon: "✦",
    color: "#FFE69A",
    image: photos.cafe,
    description:
      "Sip bright matcha while browsing ceramics, prints, tiny treasures, and handmade goods from local makers.",
  },
  {
    id: 3,
    title: "Jazz Night in the Mission",
    date: "Sat, Jun 14",
    time: "8:00 PM",
    neighborhood: "Mission District",
    distance: "~1.5 mi away",
    price: "$24",
    category: "Music",
    icon: "♫",
    color: "#C9B6FF",
    image: photos.jazz,
    description:
      "An intimate evening of modern jazz, warm lights, and neighborly energy in a beloved Mission listening room.",
  },
  {
    id: 4,
    title: "Pottery & Pastries Workshop",
    date: "Sun, Jun 15",
    time: "10:00 AM",
    neighborhood: "Richmond District",
    distance: "~3.1 mi away",
    price: "$48",
    category: "Art",
    icon: "◌",
    color: "#FFC5A1",
    image: photos.street,
    description:
      "Shape a small keepsake by hand while sharing flaky pastries and tea in a sunlit neighborhood studio.",
  },
  {
    id: 5,
    title: "Golden Gate Park Bike Adventure",
    date: "Sun, Jun 15",
    time: "1:00 PM",
    neighborhood: "Sunset District",
    distance: "~3.7 mi away",
    price: "$18",
    category: "Outdoors",
    icon: "➜",
    color: "#BBDFFF",
    image: photos.bike,
    description:
      "A breezy, beginner-friendly ride through gardens, quiet paths, and the prettiest corners of Golden Gate Park.",
  },
  {
    id: 6,
    title: "Indie Film Night at the Roxie",
    date: "Fri, Jun 13",
    time: "7:30 PM",
    neighborhood: "Mission District",
    distance: "~1.4 mi away",
    price: "$15",
    category: "Hidden Gems",
    icon: "▣",
    color: "#FFB7CE",
    image: photos.city,
    description:
      "Catch a surprising indie double feature, then stay for a casual conversation with local film lovers.",
  },
  {
    id: 7,
    title: "Ferry Building Food Crawl",
    date: "Sun, Jun 15",
    time: "11:30 AM",
    neighborhood: "Embarcadero",
    distance: "~2.2 mi away",
    price: "$$",
    category: "Food & Drinks",
    icon: "♡",
    color: "#FFE69A",
    image: photos.sf,
    description:
      "Taste your way through iconic stalls and tucked-away counters with a playful self-guided tasting card.",
  },
  {
    id: 8,
    title: "Chinatown Night Market",
    date: "Fri, Jun 13",
    time: "6:00 PM",
    neighborhood: "Chinatown",
    distance: "~2.5 mi away",
    price: "Free",
    category: "Nightlife",
    icon: "★",
    color: "#FFB7CE",
    image: photos.bridge,
    description:
      "Lanterns, late-night bites, local artists, and live performances fill the street for one sparkling evening.",
  },
]

const categories = [
  "All",
  "Food & Drinks",
  "Music",
  "Art",
  "Outdoors",
  "Nightlife",
  "Markets",
  "Wellness",
  "Hidden Gems",
]
const vibes = [
  "Cozy & Chill ☁",
  "Artsy Adventure ◌",
  "Foodie Day 🍓",
  "Main Character Energy ✦",
  "Outdoorsy 🌿",
  "Surprise Me ⚄",
]

const Icon = ({ name, size = 20 }: { name: string; size?: number }) => {
  const paths: Record<string, React.ReactNode> = {
    explore: (
      <>
        <path d="M8 2h8v2h4v4h2v8h-2v4h-4v2H8v-2H4v-4H2V8h2V4h4z" />
        <path d="m15 7-2 6-6 4 4-7z" />
      </>
    ),
    map: (
      <>
        <path d="M2 5h3V3h5v2h4V3h3v2h5v16h-3v-2h-5v2h-4v-2H7v2H2z" />
        <path d="M8 4v15M15 4v15M3 9h5m7 6h6" />
      </>
    ),
    weekend: (
      <>
        <path d="M4 4h3V2h3v2h4V2h3v2h3v3h2v15H2V7h2z" />
        <path d="M3 9h18M7 13h3v3H7zm7 0h3v3h-3z" />
      </>
    ),
    friends: (
      <>
        <path d="M5 3h7v2h2v6h-2v2H5v-2H3V5h2zM2 17h3v-2h7v2h3v5H2z" />
        <path d="M16 5h4v2h2v5h-2v2h-4m1 2h3v2h2v4h-5" />
      </>
    ),
    user: (
      <path d="M8 2h8v2h2v8h-2v2H8v-2H6V4h2zM5 17h3v-2h8v2h3v2h2v3H3v-3h2z" />
    ),
    search: (
      <>
        <path d="M7 3h8v2h3v3h2v7h-2v3h-3v2H7v-2H4v-3H2V8h2V5h3z" />
        <path d="m17 17 5 5" />
      </>
    ),
    heart: (
      <path d="M4 4h5v2h2v2h2V6h2V4h5v2h2v7h-2v3h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4v-3H2V6h2z" />
    ),
    arrow: <path d="M2 10h13V6h3v3h2v2h2v2h-2v2h-2v3h-3v-4H2z" />,
    pin: (
      <>
        <path d="M8 2h8v2h3v3h2v7h-2v3h-2v2h-2v3H9v-3H7v-2H5v-3H3V7h2V4h3z" />
        <path d="M10 7h4v2h2v4h-2v2h-4v-2H8V9h2z" />
      </>
    ),
    share: (
      <>
        <path d="M16 2h6v6h-6zM2 9h7v7H2zm14 7h6v6h-6z" />
        <path d="m9 11 7-5M9 14l7 5" />
      </>
    ),
    grid: <path d="M2 2h8v8H2zm12 0h8v8h-8zM2 14h8v8H2zm12 0h8v8h-8z" />,
    close: (
      <path d="M4 2h4v4h2v2h4V6h2V2h4v6h-2v2h-2v4h2v2h2v6h-4v-4h-2v-2h-4v2H8v4H4v-6h2v-2h2v-4H6V8H4z" />
    ),
  }
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="butt"
      strokeLinejoin="miter"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function PixelPal({
  kind = "walker",
}: {
  kind?: "walker" | "artist" | "friend"
}) {
  return (
    <span className={`pixel-pal pixel-pal-${kind}`} aria-hidden="true">
      <i className="pixel-pal-hair" />
      <i className="pixel-pal-head" />
      <i className="pixel-pal-body" />
      <i className="pixel-pal-feet" />
      <b>✦</b>
    </span>
  )
}

function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="logo"
      onClick={onClick}
      aria-label="San Friendcisco home"
    >
      <span className="logo-mark">SF</span>
      <span>
        San <i>Friend</i>cisco
      </span>
    </button>
  )
}

function Button({
  children,
  onClick,
  variant = "primary",
  className = "",
  disabled = false,
}: {
  children: React.ReactNode
  onClick?: () => void
  variant?: "primary" | "secondary" | "ghost"
  className?: string
  disabled?: boolean
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`btn btn-${variant} ${className}`}
    >
      {children}
    </button>
  )
}

function Header({
  page,
  navigate,
  savedCount,
}: {
  page: Page
  navigate: (p: Page) => void
  savedCount: number
}) {
  const links: [string, Page][] = [
    ["Discover", "discover"],
    ["My Weekend", "planner"],
    ["Map", "map"],
    ["Friends", "friends"],
    ["Saved", "profile"],
  ]
  return (
    <header className="topbar">
      <Logo onClick={() => navigate("home")} />
      <nav className="desktop-nav">
        {links.map(([label, p]) => (
          <button
            className={page === p ? "active" : ""}
            onClick={() => navigate(p)}
            key={p}
          >
            {label}
            {label === "Saved" && savedCount > 0 && <b>{savedCount}</b>}
          </button>
        ))}
      </nav>
      <Button onClick={() => navigate("generator")}>
        Plan My Weekend <span>→</span>
      </Button>
      <button
        className="avatar mini"
        onClick={() => navigate("profile")}
        aria-label="Open profile"
      >
        M
      </button>
    </header>
  )
}

function MobileNav({
  page,
  navigate,
}: {
  page: Page
  navigate: (p: Page) => void
}) {
  const links: [string, Page, string][] = [
    ["Explore", "discover", "explore"],
    ["Map", "map", "map"],
    ["Weekend", "planner", "weekend"],
    ["Friends", "friends", "friends"],
    ["Profile", "profile", "user"],
  ]
  return (
    <nav className="mobile-nav">
      {links.map(([label, p, icon]) => (
        <button
          key={p}
          className={
            page === p || (page === "detail" && p === "discover")
              ? "active"
              : ""
          }
          onClick={() => navigate(p)}
        >
          <Icon name={icon} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}

function Toast({ message }: { message: string }) {
  return (
    <div className="toast">
      <span>✦</span>
      {message}
    </div>
  )
}

function CityWorld() {
  return (
    <div
      className="city-world"
      aria-label="Pastel pixel art San Francisco neighborhood"
    >
      <div className="sun">⌣</div>
      <div className="cloud cloud-a">·ᴗ·</div>
      <div className="cloud cloud-b">·ᴗ·</div>
      <div className="hill hill-back" />
      <div className="bridge">
        <i />
        <i />
        <b />
      </div>
      <div className="houses">
        <div className="house h1">
          <i />
          <b>••</b>
        </div>
        <div className="house h2">
          <i />
          <b>••</b>
        </div>
        <div className="house h3">
          <i />
          <b>••</b>
        </div>
        <div className="house h4">
          <i />
          <b>••</b>
        </div>
      </div>
      <div className="road">
        <span className="car">
          ▣<i>● ●</i>
        </span>
        <span className="person">
          ●<br />
          ╱│╲
        </span>
      </div>
      <div className="event-pin p1">♫</div>
      <div className="event-pin p2">✿</div>
      <div className="event-pin p3">♡</div>
      <div className="pixel-label">WEEKEND MODE: ON</div>
    </div>
  )
}

function Landing({
  navigate,
  openEvent,
}: {
  navigate: (p: Page) => void
  openEvent: (id: number) => void
}) {
  return (
    <main className="landing">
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
          {events.slice(0, 3).map((event, i) => (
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
        <span>Made with ♡ in San Francisco</span>
      </footer>
    </main>
  )
}

function EventCard({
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
      <span className="collectible-rank">SF · 0{event.id}</span>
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

function Discover({
  saved,
  schedule,
  toggleSave,
  addToPlan,
  openEvent,
  navigate,
}: {
  saved: number[]
  schedule: Record<string, number[]>
  toggleSave: (id: number) => void
  addToPlan: (id: number) => void
  openEvent: (id: number) => void
  navigate: (p: Page) => void
}) {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("All")
  const [date, setDate] = useState("This Weekend")
  const filtered = events.filter(
    (e) =>
      (category === "All" || e.category === category) &&
      `${e.title} ${e.neighborhood}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  )
  const inPlan = [...schedule.saturday, ...schedule.sunday]
  return (
    <main className="page discover-page">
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
          <span>☀</span>
          <div>
            <b>68° & sunny</b>
            <small>Perfect wandering weather</small>
          </div>
        </div>
        <PixelPal />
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
        {["Today", "Tomorrow", "This Weekend", "Next Week"].map((d) => (
          <button
            className={date === d ? "active" : ""}
            onClick={() => setDate(d)}
            key={d}
          >
            {d === "This Weekend" && <span>✦ </span>}
            {d}
            <small>
              {d === "Today"
                ? "Fri 13"
                : d === "Tomorrow"
                  ? "Sat 14"
                  : d === "This Weekend"
                    ? "14–15"
                    : "16–22"}
            </small>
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
                <span>{events.find((e) => e.category === c)?.icon || "◌"}</span>
              )}
              {c}
            </button>
          ))}
        </div>
      </div>
      <div className="results-head">
        <div>
          <span className="mobile-nearby-label">
            <Icon name="pin" size={13} /> NEAR YOU · DISTANCES ESTIMATED
          </span>
          <h2>{category === "All" ? "Made for your weekend" : category}</h2>
          <p>
            <b>{filtered.length} sample adventures</b> · Curated demo listings,
            not live verified
          </p>
        </div>
        <div className="view-controls">
          <button>↕ Sort</button>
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
          <span>☁</span>
          <h2>No tiny adventures found</h2>
          <p>Try another neighborhood or category.</p>
          <Button
            onClick={() => {
              setQuery("")
              setCategory("All")
            }}
          >
            Clear filters
          </Button>
        </div>
      )}
    </main>
  )
}

function Detail({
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
            <small>This cutie is waiting in your Saturday plan.</small>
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
              <small>{event.time} · about 2 hrs</small>
            </div>
            <div>
              <span>⌖</span>
              <b>{event.neighborhood}</b>
              <small>{event.distance} · estimated</small>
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
            <div className="mini-streets" />
            <span className="map-pin-big">{event.icon}</span>
            <div>
              <b>{event.neighborhood}</b>
              <small>Exact location shown after adding</small>
            </div>
          </div>
          <h2>Getting there</h2>
          <div className="travel-row">
            {[
              ["Walk", "24 min", "♧"],
              ["Transit", "12 min", "▣"],
              ["Drive", "9 min", "◇"],
            ].map((x, i) => (
              <button className={i === 1 ? "active" : ""} key={x[0]}>
                <span>{x[2]}</span>
                <b>{x[0]}</b>
                <small>{x[1]} est.</small>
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
            onClick={() => notify("Share link copied—send the fun!")}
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
          {events
            .filter((e) => e.id !== event.id)
            .slice(0, 3)
            .map((e) => (
              <button
                key={e.id}
                className="mini-event"
                onClick={() => openEvent(e.id)}
              >
                <img src={e.image} alt="" />
                <div>
                  <b>{e.title}</b>
                  <small>{e.distance}</small>
                </div>
              </button>
            ))}
        </div>
      </section>
    </main>
  )
}

function Planner({
  schedule,
  setSchedule,
  openEvent,
  navigate,
  notify,
}: {
  schedule: Record<string, number[]>
  setSchedule: React.Dispatch<React.SetStateAction<Record<string, number[]>>>
  openEvent: (id: number) => void
  navigate: (p: Page) => void
  notify: (m: string) => void
}) {
  const [day, setDay] = useState<"saturday" | "sunday">("saturday")
  const [vibe, setVibe] = useState(vibes[0])
  const ids = schedule[day]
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
          <span className="eyebrow">MY WEEKEND · JUNE 14–15</span>
          <h1>
            Let's make weekend magic! <em>✦</em>
          </h1>
          <p>Drag, shuffle, and make it all feel just right.</p>
        </div>
        <div className="planner-actions">
          <Button
            variant="secondary"
            onClick={() =>
              notify("A shareable weekend link is on your clipboard!")
            }
          >
            <Icon name="share" /> Share
          </Button>
          <Button
            onClick={() => notify("Weekend saved—future you says thanks!")}
          >
            Save Plan
          </Button>
        </div>
        <PixelPal kind="artist" />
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
              ids.map((id, index) => {
                const event = events.find((e) => e.id === id)!
                return (
                  <div key={id}>
                    {index > 0 && (
                      <div className="travel-time">
                        <span>↓</span>
                        <b>~{10 + index * 4} min travel</b>
                        <small>estimated by transit</small>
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
                        <small>{index % 2 ? "2 hrs" : "1.5 hrs"}</small>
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
            {ids.length > 1 && (
              <div className="conflict-note">
                <span>✦</span>
                <div>
                  <b>Your timing looks lovely!</b>
                  <small>We added travel buffers between each stop.</small>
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

function Generator({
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
  const [plan, setPlan] = useState([2, 1, 3])
  const [loading, setLoading] = useState(false)
  const generate = () => {
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      setStep(1)
    }, 950)
  }
  const shuffle = () => setPlan((p) => [...p.slice(1), p[0]])
  const swap = (index: number) =>
    setPlan((p) =>
      p.map((id, i) =>
        i === index ? events.find((e) => !p.includes(e.id))!.id : id,
      ),
    )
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
                  <span className="walking">♟</span> Finding tiny adventures...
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
              {group} · {budget} · Mostly walkable
            </p>
          </div>
          <div className="generated-layout">
            <div className="generated-list">
              <h2>Saturday, June 14</h2>
              {plan.map((id, i) => {
                const e = events.find((x) => x.id === id)!
                return (
                  <div key={id}>
                    {i > 0 && (
                      <div className="route-line">
                        ↓ &nbsp; {8 + i * 6} min estimated travel
                      </div>
                    )}
                    <article>
                      <span className="gen-time">
                        {["10:00 AM", "12:30 PM", "7:00 PM"][i]}
                      </span>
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
                  <b>7.5 hrs</b>
                  <small>adventure time</small>
                </span>
                <span>
                  <b>3.2 mi</b>
                  <small>total distance</small>
                </span>
              </div>
              <Button
                onClick={() => {
                  savePlan(plan)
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

function Friends({ notify }: { notify: (m: string) => void }) {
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
            {events.slice(0, 3).map((e, i) => (
              <article key={e.id}>
                <b>{["11:00", "3:00", "8:00"][i]}</b>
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
            onClick={() => notify("Private share link copied!")}
          >
            <Icon name="share" />
            <span>
              <b>Share this plan</b>
              <small>Anyone with link can view</small>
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
              <input placeholder="friend@example.com" />
            </label>
            <textarea placeholder="Come make weekend magic with me!" />
            <Button
              onClick={() => {
                setInviteOpen(false)
                notify("Invitation sent with extra sparkle!")
              }}
            >
              Send Invitation
            </Button>
          </div>
        </div>
      )}
    </main>
  )
}

function MapPage({ openEvent }: { openEvent: (id: number) => void }) {
  const [selected, setSelected] = useState(0)
  const positions = [
    [58, 62],
    [47, 47],
    [67, 55],
    [26, 39],
    [18, 65],
    [77, 68],
    [83, 38],
    [65, 30],
  ]
  return (
    <main className="map-page">
      <div className="map-sidebar">
        <span className="eyebrow">EXPLORE THE CITY</span>
        <h1>
          Wander this way <em>✦</em>
        </h1>
        <label className="searchbox">
          <Icon name="search" />
          <input placeholder="Search this area..." />
        </label>
        <p>
          <b>8 sample adventures</b> around San Francisco
        </p>
        <div className="map-list">
          {events.slice(0, 5).map((e, i) => (
            <button
              key={e.id}
              className={selected === i ? "active" : ""}
              onClick={() => setSelected(i)}
            >
              <img src={e.image} alt="" />
              <div>
                <small>
                  {e.category} · {e.distance}
                </small>
                <b>{e.title}</b>
                <span>
                  {e.date} · {e.time}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
      <div className="map-canvas">
        <div className="water-label">
          SAN FRANCISCO BAY <span>≈ ≈ ≈</span>
        </div>
        <div className="park-shape">GOLDEN GATE PARK</div>
        {[
          "Richmond",
          "Marina",
          "North Beach",
          "Chinatown",
          "Hayes Valley",
          "Mission",
          "SoMa",
          "Sunset",
        ].map((n, i) => (
          <span className={`hood hood-${i}`}>{n}</span>
        ))}
        <div className="map-roads">
          {Array.from({ length: 9 }).map((_, i) => (
            <i
              key={i}
              style={{
                transform: `rotate(${i * 17}deg)`,
                top: `${10 + i * 8}%`,
              }}
            />
          ))}
        </div>
        {events.map((e, i) => (
          <button
            key={e.id}
            onClick={() => setSelected(i)}
            className={`cute-pin ${selected === i ? "active" : ""}`}
            style={{
              left: `${positions[i][0]}%`,
              top: `${positions[i][1]}%`,
              background: e.color,
            }}
          >
            {e.icon}
            <small>{e.price}</small>
          </button>
        ))}
        <div className="map-card-mobile">
          <img src={events[selected].image} alt="" />
          <div>
            <small>{events[selected].category}</small>
            <h3>{events[selected].title}</h3>
            <p>{events[selected].distance}</p>
          </div>
          <button onClick={() => openEvent(events[selected].id)}>→</button>
        </div>
        <div className="map-label">
          INTERACTIVE MAP PROTOTYPE · DISTANCES ESTIMATED
        </div>
      </div>
    </main>
  )
}

function Profile({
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
              <span>♡</span>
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

export default function App() {
  const [page, setPage] = useState<Page>("home")
  const [selectedId, setSelectedId] = useState(1)
  const [saved, setSaved] = useState<number[]>(() =>
    JSON.parse(localStorage.getItem("sf-saved") || "[2,6]"),
  )
  const [schedule, setSchedule] = useState<Record<string, number[]>>(() =>
    JSON.parse(
      localStorage.getItem("sf-plan") || '{"saturday":[2,1,3],"sunday":[5]}',
    ),
  )
  const [toast, setToast] = useState("")
  useEffect(
    () => localStorage.setItem("sf-saved", JSON.stringify(saved)),
    [saved],
  )
  useEffect(
    () => localStorage.setItem("sf-plan", JSON.stringify(schedule)),
    [schedule],
  )
  useEffect(() => {
    scrollTo({ top: 0, behavior: "smooth" })
  }, [page])
  const notify = (message: string) => {
    setToast(message)
    setTimeout(() => setToast(""), 2600)
  }
  const navigate = (p: Page) => setPage(p)
  const openEvent = (id: number) => {
    setSelectedId(id)
    setPage("detail")
  }
  const toggleSave = (id: number) => {
    const adding = !saved.includes(id)
    setSaved((s) => (adding ? [...s, id] : s.filter((x) => x !== id)))
    notify(
      adding
        ? "Saved to your little keepsake box!"
        : "Removed from saved adventures",
    )
  }
  const addToPlan = (id: number) => {
    const exists = [...schedule.saturday, ...schedule.sunday].includes(id)
    if (exists) {
      notify("Already waiting in your weekend!")
      return
    }
    setSchedule((s) => ({ ...s, saturday: [...s.saturday, id] }))
    notify("Adventure unlocked! Added to Saturday.")
  }
  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedId) || events[0],
    [selectedId],
  )
  const chrome = page !== "home" || true
  return (
    <div className={`app page-${page}`}>
      {chrome && (
        <Header page={page} navigate={navigate} savedCount={saved.length} />
      )}
      {page === "home" && <Landing navigate={navigate} openEvent={openEvent} />}
      {page === "discover" && (
        <Discover
          saved={saved}
          schedule={schedule}
          toggleSave={toggleSave}
          addToPlan={addToPlan}
          openEvent={openEvent}
          navigate={navigate}
        />
      )}
      {page === "detail" && (
        <Detail
          event={selectedEvent}
          saved={saved.includes(selectedId)}
          inPlan={[...schedule.saturday, ...schedule.sunday].includes(
            selectedId,
          )}
          toggleSave={() => toggleSave(selectedId)}
          addToPlan={() => addToPlan(selectedId)}
          navigate={navigate}
          notify={notify}
          openEvent={openEvent}
        />
      )}
      {page === "planner" && (
        <Planner
          schedule={schedule}
          setSchedule={setSchedule}
          openEvent={openEvent}
          navigate={navigate}
          notify={notify}
        />
      )}
      {page === "generator" && (
        <Generator
          savePlan={(ids) => {
            setSchedule((s) => ({ ...s, saturday: ids }))
            notify("Your generated weekend is saved!")
          }}
          navigate={navigate}
        />
      )}
      {page === "friends" && <Friends notify={notify} />}
      {page === "map" && <MapPage openEvent={openEvent} />}
      {page === "profile" && (
        <Profile saved={saved} openEvent={openEvent} navigate={navigate} />
      )}
      <MobileNav page={page} navigate={navigate} />
      {toast && <Toast message={toast} />}
    </div>
  )
}
