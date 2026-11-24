import type { LatLng } from "@/types"

/**
 * Reference point for distances until the user shares their location.
 * Union Square is used as a neutral "downtown" origin.
 */
export const ORIGIN: LatLng & { label: string } = {
  label: "Union Square",
  lat: 37.788,
  lng: -122.4075,
}

/** Great-circle ("as the crow flies") distance in miles. Not a route distance. */
export function straightLineMiles(a: LatLng, b: LatLng): number {
  const R = 3958.8
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export const distanceFromOrigin = (p: LatLng) => straightLineMiles(ORIGIN, p)

export const formatMiles = (mi: number) => `~${mi < 10 ? mi.toFixed(1) : Math.round(mi)} mi`

/** Sum of straight-line legs between consecutive stops. */
export const pathMiles = (stops: LatLng[]) =>
  stops.slice(1).reduce((sum, s, i) => sum + straightLineMiles(stops[i], s), 0)
