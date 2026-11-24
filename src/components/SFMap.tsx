import { useEffect, useMemo, useRef, useState } from "react"
import Supercluster from "supercluster"
import maplibregl, {
  type Map as MLMap,
  type Marker,
  type StyleSpecification,
} from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import type { EventItem } from "@/types"

/**
 * Real, interactive San Francisco map (MapLibre GL + OpenFreeMap vector tiles,
 * no API key). Override the basemap with VITE_MAP_STYLE_URL (e.g. a MapTiler or
 * Mapbox-compatible style URL) — keys belong in .env, never in code.
 */
const STYLE_URL =
  import.meta.env.VITE_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/positron"

const SF_CENTER: [number, number] = [-122.4386, 37.7642]
const SF_BOUNDS: [[number, number], [number, number]] = [
  [-122.62, 37.68],
  [-122.33, 37.84],
]

/** Pastel recolor of the base style, applied by layer id/type. */
const PALETTE = {
  background: "#FFF9F0",
  water: "#BBDFFF",
  park: "#CFEEDB",
  residential: "#FBF2E6",
  building: "#F4E8D8",
  road: "#FFFFFF",
  roadCasing: "#EADBC6",
  major: "#FFF1C7",
  rail: "#DCCFE9",
  label: "#6B6478",
  halo: "#FFF9F0",
}

function pastelize(map: MLMap) {
  const set = (id: string, prop: string, value: unknown) => {
    try {
      map.setPaintProperty(id, prop, value)
    } catch {
      /* layer or property not present in this style */
    }
  }
  for (const layer of map.getStyle().layers ?? []) {
    const { id, type } = layer
    if (type === "background") set(id, "background-color", PALETTE.background)
    else if (/water/.test(id) && type === "fill") set(id, "fill-color", PALETTE.water)
    else if (/water/.test(id) && type === "line") set(id, "line-color", PALETTE.water)
    else if (/park|wood|grass/.test(id) && type === "fill") {
      set(id, "fill-color", PALETTE.park)
      set(id, "fill-opacity", 1)
    } else if (/residential/.test(id)) set(id, "fill-color", PALETTE.residential)
    else if (id === "building") {
      set(id, "fill-color", PALETTE.building)
      set(id, "fill-outline-color", "#E6D5BF")
    } else if (/casing/.test(id)) set(id, "line-color", PALETTE.roadCasing)
    else if (/major|motorway/.test(id) && type === "line") set(id, "line-color", PALETTE.major)
    else if (/highway|road/.test(id) && type === "line") set(id, "line-color", PALETTE.road)
    else if (/rail/.test(id)) set(id, "line-color", PALETTE.rail)
    else if (type === "symbol") {
      set(id, "text-color", PALETTE.label)
      set(id, "text-halo-color", PALETTE.halo)
      set(id, "text-halo-width", 1.6)
    }
  }
}

function pinElement(e: EventItem, selected: boolean, onClick: () => void) {
  const el = document.createElement("button")
  el.type = "button"
  el.className = `sf-pin${selected ? " is-selected" : ""}`
  el.style.setProperty("--pin", e.color)
  el.setAttribute("aria-label", `${e.title}, ${e.date} ${e.time}`)
  el.title = e.title
  el.innerHTML = `<span class="sf-pin-face" aria-hidden="true">${e.icon}</span><i class="sf-pin-tail" aria-hidden="true"></i>`
  el.addEventListener("click", (ev) => {
    ev.stopPropagation()
    onClick()
  })
  return wrap(el, selected ? "sf-marker is-selected" : "sf-marker")
}

/**
 * MapLibre positions markers via `transform` on the marker element, so hover /
 * selected effects must live on an inner element — never on the wrapper.
 */
function wrap(inner: HTMLElement, className: string) {
  const outer = document.createElement("div")
  outer.className = className
  outer.appendChild(inner)
  return outer
}

function clusterElement(count: number, onClick: () => void) {
  const el = document.createElement("button")
  el.type = "button"
  el.className = "sf-cluster"
  el.setAttribute("aria-label", `${count} events here — zoom in`)
  el.innerHTML = `<b>${count}</b><small>events</small>`
  el.addEventListener("click", (ev) => {
    ev.stopPropagation()
    onClick()
  })
  return wrap(el, "sf-marker sf-marker-cluster")
}

export function SFMap({
  events,
  selectedId,
  onSelect,
  variant = "full",
  className = "",
}: {
  events: EventItem[]
  selectedId?: number
  onSelect?: (id: number) => void
  /** "full" = main map page; "mini" = small embedded preview. */
  variant?: "full" | "mini"
  className?: string
}) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MLMap | null>(null)
  const markers = useRef(new Map<string, Marker>())
  const selectedMarker = useRef<Marker | null>(null)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)

  // Keep latest props reachable from map event handlers.
  const latest = useRef({ events, selectedId, onSelect })
  latest.current = { events, selectedId, onSelect }

  // ── Create the map once ────────────────────────────────
  useEffect(() => {
    if (!container.current) return
    const initialSel = latest.current.events.find(
      (e) => e.id === latest.current.selectedId,
    )
    let map: MLMap
    try {
      map = new maplibregl.Map({
        container: container.current,
        style: STYLE_URL as string | StyleSpecification,
        center: initialSel ? [initialSel.lng, initialSel.lat] : SF_CENTER,
        zoom: variant === "mini" ? 14 : 12,
        minZoom: 10,
        maxZoom: 18,
        maxBounds: [
          [-122.9, 37.55],
          [-122.1, 37.95],
        ],
        attributionControl: { compact: true },
        cooperativeGestures: variant === "mini",
        dragRotate: false,
        pitchWithRotate: false,
      })
    } catch {
      setFailed(true)
      return
    }
    map.touchZoomRotate.disableRotation()
    if (variant === "full")
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right")
    mapRef.current = map

    map.on("load", () => {
      pastelize(map)
      setReady(true)
    })
    map.on("error", (e) => {
      // Style/tiles unreachable before first load → show the fallback.
      if (!map.isStyleLoaded()) {
        console.warn("Map failed to load", e.error)
        setFailed(true)
      }
    })
    map.on("moveend", () => syncRef.current())

    const ro = new ResizeObserver(() => map.resize())
    ro.observe(container.current)
    return () => {
      ro.disconnect()
      markers.current.forEach((m) => m.remove())
      markers.current.clear()
      selectedMarker.current?.remove()
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant])

  // ── Cluster the non-selected events for the current view ──
  const index = useMemo(() => {
    const sc = new Supercluster<{ id: number }>({
      radius: 52,
      maxZoom: 15,
    })
    sc.load(
      events
        .filter((e) => e.id !== selectedId)
        .map((e) => ({
          type: "Feature" as const,
          properties: { id: e.id },
          geometry: { type: "Point" as const, coordinates: [e.lng, e.lat] },
        })),
    )
    return sc
  }, [events, selectedId])

  const syncRef = useRef(() => {})
  syncRef.current = () => {
    const map = mapRef.current
    if (!map || !ready) return
    const b = map.getBounds()
    const zoom = Math.floor(map.getZoom())
    const items =
      variant === "full"
        ? index.getClusters([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], zoom)
        : index.getClusters([-180, -85, 180, 85], 22)
    const seen = new Set<string>()
    for (const f of items) {
      const coords = f.geometry.coordinates as [number, number]
      const p = f.properties as { cluster?: boolean; cluster_id?: number; point_count?: number; id?: number }
      const key = p.cluster ? `c${p.cluster_id}-${p.point_count}` : `e${p.id}`
      seen.add(key)
      if (markers.current.has(key)) continue
      let el: HTMLElement
      if (p.cluster) {
        const clusterId = p.cluster_id!
        el = clusterElement(p.point_count ?? 0, () =>
          map.easeTo({
            center: coords,
            zoom: Math.min(index.getClusterExpansionZoom(clusterId) + 0.2, 17),
          }),
        )
      } else {
        const ev = latest.current.events.find((e) => e.id === p.id)
        if (!ev) continue
        el = pinElement(ev, false, () => latest.current.onSelect?.(ev.id))
      }
      markers.current.set(
        key,
        new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat(coords).addTo(map),
      )
    }
    for (const [key, m] of markers.current)
      if (!seen.has(key)) {
        m.remove()
        markers.current.delete(key)
      }
  }

  useEffect(() => {
    // New data: rebuild every marker.
    markers.current.forEach((m) => m.remove())
    markers.current.clear()
    syncRef.current()
  }, [index, ready])

  // ── Selected event: always-visible highlighted pin ─────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    selectedMarker.current?.remove()
    selectedMarker.current = null
    const sel = events.find((e) => e.id === selectedId)
    if (!sel) return
    selectedMarker.current = new maplibregl.Marker({
      element: pinElement(sel, true, () => onSelect?.(sel.id)),
      anchor: "bottom",
    })
      .setLngLat([sel.lng, sel.lat])
      .addTo(map)
    const target = variant === "mini" ? 14.5 : Math.max(map.getZoom(), 14)
    map.easeTo({
      center: [sel.lng, sel.lat],
      zoom: target,
      duration: variant === "mini" ? 0 : 600,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ready])

  // ── Full map without a selection: fit all events ───────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || variant !== "full" || selectedId != null) return
    if (!events.length) {
      map.fitBounds(SF_BOUNDS, { padding: 30, duration: 0 })
      return
    }
    const b = new maplibregl.LngLatBounds()
    events.forEach((e) => b.extend([e.lng, e.lat]))
    map.fitBounds(b, { padding: 60, maxZoom: 14, duration: 500 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, variant])

  return (
    <div className={`sf-map sf-map-${variant} ${className}`}>
      <div ref={container} className="sf-map-canvas" />
      {failed && (
        <div className="sf-map-fallback" role="status">
          <span>☁</span>
          <b>The map is taking a nap</b>
          <small>Couldn't load map tiles—check your connection and try again.</small>
        </div>
      )}
    </div>
  )
}
