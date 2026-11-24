import { Suspense, lazy, type ComponentProps } from "react"

const SFMapImpl = lazy(() => import("./SFMap").then((m) => ({ default: m.SFMap })))

/** Code-split wrapper: the map library only loads on pages that show a map. */
export function SFMap(props: ComponentProps<typeof SFMapImpl>) {
  return (
    <Suspense fallback={<div className="sf-map sf-map-loading" aria-busy="true" />}>
      <SFMapImpl {...props} />
    </Suspense>
  )
}
