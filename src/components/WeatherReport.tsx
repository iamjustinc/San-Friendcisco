import { fromISODate } from "@/lib/dates"
import { type DayForecast, type ForecastState, type WeatherKind, FORECAST_DAYS, forecastFor } from "@/lib/weather"

const ADVICE: Record<WeatherKind, string> = {
  sunny: "Picnic & waterfront weather!",
  pleasant: "A lovely mix of indoor and outdoor",
  cloudy: "Soft light—great for strolling",
  foggy: "Classic Karl the Fog—bring layers",
  rainy: "Cozy indoor day: museums & cafés",
  stormy: "Stay snug indoors today",
  cold: "Chilly—cozy indoor picks win",
  windy: "Breezy—sheltered spots recommended",
}

/** Tiny animated pixel-art sky for a forecast bucket. */
export function PixelSky({ kind }: { kind: WeatherKind }) {
  return (
    <span className={`pixel-sky sky-${kind}`} aria-hidden="true">
      <i className="sky-sun" />
      <i className="sky-cloud" />
      <i className="sky-drops" />
    </span>
  )
}

function DayCard({
  label,
  dateISO,
  forecast,
  state,
  active,
  onPick,
}: {
  label: string
  dateISO: string
  forecast?: DayForecast
  state: ForecastState
  active: boolean
  onPick: () => void
}) {
  const d = fromISODate(dateISO)
  const dateText = d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
  return (
    <button
      className={`weather-day${active ? " active" : ""}${forecast ? ` wx-${forecast.kind}` : " wx-none"}`}
      onClick={onPick}
      aria-pressed={active}
    >
      <span className="weather-day-head">
        <b>{label}</b>
        <small>{dateText}</small>
      </span>
      {state.status === "loading" ? (
        <span className="weather-loading">
          <i />
          <i />
          <small>Checking the sky…</small>
        </span>
      ) : forecast ? (
        <>
          <PixelSky kind={forecast.kind} />
          <span className="weather-temp">
            <b>{forecast.high}°</b>
            <small>/ {forecast.low}°F</small>
          </span>
          <span className="weather-cond">
            {forecast.icon} {forecast.condition}
          </span>
          <span className="weather-stats">
            <span title="Chance of precipitation">☂ {forecast.precip ?? "–"}%</span>
            <span title="Max wind">༄ {forecast.wind} mph</span>
          </span>
          <span className="weather-advice">{ADVICE[forecast.kind]}</span>
        </>
      ) : (
        <span className="weather-na">
          <span className="weather-na-art">?</span>
          <b>
            {state.status === "error" ? "Weather unavailable" : "Forecast not available yet"}
          </b>
          <small>
            {state.status === "error"
              ? "Couldn't reach the weather service."
              : `Forecasts reach about ${FORECAST_DAYS} days ahead.`}
          </small>
        </span>
      )}
    </button>
  )
}

export function WeatherReport({
  saturdayISO,
  sundayISO,
  state,
  day,
  onPickDay,
}: {
  saturdayISO: string
  sundayISO: string
  state: ForecastState
  day: "saturday" | "sunday"
  onPickDay: (d: "saturday" | "sunday") => void
}) {
  return (
    <section className="weather-report" aria-label="Weekend weather">
      <div className="weather-report-head">
        <span className="eyebrow">WEEKEND WEATHER · SAN FRANCISCO</span>
        <small>
          Live forecast from{" "}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo
          </a>
        </small>
      </div>
      <div className="weather-days">
        <DayCard
          label="Saturday"
          dateISO={saturdayISO}
          forecast={forecastFor(state, saturdayISO)}
          state={state}
          active={day === "saturday"}
          onPick={() => onPickDay("saturday")}
        />
        <DayCard
          label="Sunday"
          dateISO={sundayISO}
          forecast={forecastFor(state, sundayISO)}
          state={state}
          active={day === "sunday"}
          onPick={() => onPickDay("sunday")}
        />
      </div>
    </section>
  )
}
