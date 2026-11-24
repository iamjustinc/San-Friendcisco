import { Suspense, lazy, type ComponentProps } from "react"
import { Mascot } from "./Mascot"

const SFMapImpl = lazy(() => import("./SFMap").then((m) => ({ default: m.SFMap })))

/** Code-split wrapper: the map library only loads on pages that show a map. */
export function SFMap(props: ComponentProps<typeof SFMapImpl>) {
  return (
    <Suspense
      fallback={
        <div className="sf-map sf-map-loading" aria-busy="true">
          <Mascot state="walk" scale={2} label="Loading map" />
          <small>Unfolding the map…</small>
        </div>
      }
    >
      <SFMapImpl {...props} />
    </Suspense>
  )
}
