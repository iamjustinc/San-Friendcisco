import { useEffect, useState } from "react"

/**
 * Real San Francisco forecast from Open-Meteo (https://open-meteo.com) —
 * free, no API key. Only dates inside the provider's forecast window are
 * ever shown; anything else is reported as "not available yet".
 */
export const FORECAST_DAYS = 16
const SF = { lat: 37.7749, lng: -122.4194 }
const URL =
  `https://api.open-meteo.com/v1/forecast?latitude=${SF.lat}&longitude=${SF.lng}` +
  "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max" +
  `&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FLos_Angeles&forecast_days=${FORECAST_DAYS}`

export type WeatherKind = "sunny" | "pleasant" | "cloudy" | "foggy" | "rainy" | "stormy" | "cold" | "windy"

export type DayForecast = {
  dateISO: string
  code: number
  high: number
  low: number
  /** Max precipitation probability, % (may be null if the model has none). */
  precip: number | null
  wind: number
  condition: string
  kind: WeatherKind
  icon: string
}

/** WMO weather codes → short label. */
export function describeCode(code: number): string {
  if (code === 0) return "Clear skies"
  if (code <= 2) return "Partly sunny"
  if (code === 3) return "Overcast"
  if (code === 45 || code === 48) return "Foggy"
  if (code >= 51 && code <= 57) return "Drizzle"
  if (code >= 61 && code <= 67) return "Rain"
  if (code >= 71 && code <= 77) return "Snow"
  if (code >= 80 && code <= 82) return "Rain showers"
  if (code >= 85 && code <= 86) return "Snow showers"
  if (code >= 95) return "Thunderstorms"
  return "Mixed"
}

/** Planning-oriented bucket for a day's forecast. */
export function classify(f: Pick<DayForecast, "code" | "high" | "precip" | "wind">): WeatherKind {
  const rain = (f.code >= 61 && f.code <= 67) || (f.code >= 80 && f.code <= 82)
  const drizzle = f.code >= 51 && f.code <= 57
  if (f.code >= 95) return "stormy"
  // Light drizzle with a low chance of rain isn't worth cancelling a picnic over.
  if (rain || (drizzle && (f.precip ?? 100) >= 40) || (f.precip ?? 0) >= 55) return "rainy"
  if (drizzle) return "cloudy"
  if (f.wind >= 22) return "windy"
  if (f.high < 56) return "cold"
  if (f.code === 45 || f.code === 48) return "foggy"
  if (f.code === 3) return "cloudy"
  if (f.code <= 1 && f.high >= 62) return "sunny"
  return "pleasant"
}

export const ICONS: Record<WeatherKind, string> = {
  sunny: "☀",
  pleasant: "⛅",
  cloudy: "☁",
  foggy: "≋",
  rainy: "☂",
  stormy: "⚡",
  cold: "❄",
  windy: "༄",
}

/** Weather where outdoor plans deserve a gentle heads-up. */
export const isRough = (k: WeatherKind) =>
  k === "rainy" || k === "stormy" || k === "cold" || k === "windy"

type Daily = {
  time: string[]
  weather_code: number[]
  temperature_2m_max: number[]
  temperature_2m_min: number[]
  precipitation_probability_max: (number | null)[]
  wind_speed_10m_max: number[]
}

export function parseForecast(json: { daily?: Daily }): Record<string, DayForecast> {
  const d = json.daily
  if (!d?.time) throw new Error("Unexpected forecast response")
  const out: Record<string, DayForecast> = {}
  d.time.forEach((dateISO, i) => {
    const base = {
      code: d.weather_code[i],
      high: Math.round(d.temperature_2m_max[i]),
      low: Math.round(d.temperature_2m_min[i]),
      precip: d.precipitation_probability_max[i] ?? null,
      wind: Math.round(d.wind_speed_10m_max[i]),
    }
    if ([base.code, base.high, base.low].some((v) => v == null || Number.isNaN(v))) return
    const kind = classify(base)
    out[dateISO] = { dateISO, ...base, condition: describeCode(base.code), kind, icon: ICONS[kind] }
  })
  return out
}

export type ForecastState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; days: Record<string, DayForecast>; fetchedAt: number }

let cache: { at: number; days: Record<string, DayForecast> } | null = null
let inflight: Promise<Record<string, DayForecast>> | null = null
const TTL = 30 * 60 * 1000

export function fetchForecast(): Promise<Record<string, DayForecast>> {
  if (cache && Date.now() - cache.at < TTL) return Promise.resolve(cache.days)
  inflight ??= fetch(URL)
    .then((r) => {
      if (!r.ok) throw new Error(`Weather service responded ${r.status}`)
      return r.json()
    })
    .then((json) => {
      const days = parseForecast(json)
      cache = { at: Date.now(), days }
      return days
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

/** React hook: SF daily forecast (loading → ready | error). */
export function useForecast(): ForecastState {
  const [state, setState] = useState<ForecastState>(
    cache ? { status: "ready", days: cache.days, fetchedAt: cache.at } : { status: "loading" },
  )
  useEffect(() => {
    let alive = true
    fetchForecast()
      .then((days) => alive && setState({ status: "ready", days, fetchedAt: cache?.at ?? Date.now() }))
      .catch((e: Error) => alive && setState({ status: "error", message: e.message }))
    return () => {
      alive = false
    }
  }, [])
  return state
}

/** Forecast for a date if the provider covers it; otherwise undefined. */
export const forecastFor = (state: ForecastState, dateISO: string) =>
  state.status === "ready" ? state.days[dateISO] : undefined
