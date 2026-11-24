import { fromISODate } from "@/lib/dates"
import { type ForecastState, type WeatherKind, FORECAST_DAYS, forecastFor, isRough } from "@/lib/weather"

export const WEATHER_TIP: Record<WeatherKind, string> = {
  sunny: "Picnic weather!",
  pleasant: "Indoor + outdoor mix",
  cloudy: "Soft light for strolling",
  foggy: "Karl the Fog—layers",
  rainy: "Indoor day: cafés & museums",
  stormy: "Stay snug indoors",
  cold: "Chilly—cozy picks win",
  windy: "Breezy—sheltered spots",
}

/** Tiny animated pixel-art sky for a forecast bucket. */
export function PixelSky({ kind }: { kind: WeatherKind | "none" }) {
  return (
    <span className={`pixel-sky sky-${kind}`} aria-hidden="true">
      <i className="sky-sun" />
      <i className="sky-cloud" />
      <i className="sky-drops" />
    </span>
  )
}

/**
 * Compact Saturday / Sunday weather switcher for the vibe planner.
 * Real Open-Meteo data only; outside the forecast window it says so.
 */
export function WeatherMini({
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
  const days = [
    ["saturday", "Sat", saturdayISO],
    ["sunday", "Sun", sundayISO],
  ] as const
  return (
    <div className="wx-mini" role="group" aria-label="Weekend weather — pick a day to plan">
      {days.map(([d, short, iso]) => {
        const f = forecastFor(state, iso)
        const rough = f && isRough(f.kind)
        return (
          <button
            key={d}
            className={`wx-chip${day === d ? " active" : ""}${rough ? " is-rough" : ""}`}
            onClick={() => onPickDay(d)}
            aria-pressed={day === d}
            title={f ? `${f.condition}, high ${f.high}°, ${f.precip ?? "–"}% rain, wind ${f.wind} mph` : undefined}
          >
            <PixelSky kind={f?.kind ?? "none"} />
            <span className="wx-chip-text">
              <b>
                <span>{`${short} ${fromISODate(iso).getDate()}`}</span>
                {state.status === "ready" && f && <em>{f.high}°</em>}
              </b>
              <small>
                {state.status === "loading"
                  ? "Checking sky…"
                  : f
                    ? `${f.condition} · ☂${f.precip ?? "–"}%`
                    : state.status === "error"
                      ? "Weather unavailable"
                      : "Forecast not out yet"}
              </small>
            </span>
            {rough && (
              <span className="wx-flag" aria-label="Rough weather">
                !
              </span>
            )}
          </button>
        )
      })}
      <a className="wx-credit" href="https://open-meteo.com/" target="_blank" rel="noreferrer">
        Live · Open-Meteo{state.status === "ready" ? "" : ` · ${FORECAST_DAYS}-day window`}
      </a>
    </div>
  )
}
