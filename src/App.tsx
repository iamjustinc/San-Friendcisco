import { useCallback, useEffect, useRef, useState } from "react"
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom"
import type { ReactNode } from "react"
import type { EventItem, Page } from "@/types"
import { type Plan, isWeekendDate, migratePlan, plannedEventIds, starterPlan } from "@/lib/plan"
import { toISODate, upcomingWeekend } from "@/lib/dates"
import { eventById } from "@/data/events"
import { PATHS, eventPath, pageFromPath } from "@/routes"
import { useStoredState } from "@/hooks"
import { Header } from "@/components/Header"
import { MobileNav } from "@/components/MobileNav"
import { Toast } from "@/components/Toast"
import { Landing } from "@/pages/Landing"
import { Discover } from "@/pages/Discover"
import { Detail } from "@/pages/Detail"
import { Planner } from "@/pages/Planner"
import { Generator } from "@/pages/Generator"
import { Friends } from "@/pages/Friends"
import { MapPage } from "@/pages/MapPage"
import { Profile } from "@/pages/Profile"
import { MascotGallery } from "@/pages/MascotGallery"
import { SharedPlan } from "@/pages/SharedPlan"
import { Staff } from "@/pages/Staff"
import { type Override, syncItinerary, useEventChanges } from "@/lib/api"
import { applyChanges, normalizePlan } from "@/lib/eventChanges"

/** Resolves /events/:id to a sample event, or redirects to Discover. */
function EventRoute({ children }: { children: (e: EventItem) => ReactNode }) {
  const event = eventById(Number(useParams().id))
  return event ? children(event) : <Navigate to={PATHS.discover} replace />
}

/** Saved v2 plan → migrated Phase-1 plan → starter sample plan. */
function initialPlan(): Plan {
  try {
    if (localStorage.getItem("sf-plan-v2")) return {}
    const legacy = localStorage.getItem("sf-plan")
    if (legacy) return migratePlan(JSON.parse(legacy))
  } catch {
    /* storage unavailable */
  }
  return starterPlan()
}

export default function App() {
  const location = useLocation()
  const routerNavigate = useNavigate()
  const page = pageFromPath(location.pathname)

  const [saved, setSaved] = useStoredState<number[]>("sf-saved", [2, 6])
  const [plan, setPlan] = useStoredState<Plan>("sf-plan-v2", initialPlan())
  const planned = plannedEventIds(plan)
  const [, setScheduleVersion] = useState(0)

  // Planner schedule changes → update events, move itinerary items, re-render
  useEventChanges(
    useCallback(
      (changes: Record<string, Override>) => {
        if (!applyChanges(changes)) return
        setScheduleVersion((v) => v + 1)
        setPlan((p) => normalizePlan(p))
      },
      [setPlan],
    ),
  )
  // Keep the server's copy of this itinerary current so schedule-change
  // emails reach the right people (quietly; removal handles its own errors).
  const plannedKey = [...planned].sort((a, b) => a - b).join(",")
  useEffect(() => {
    const t = window.setTimeout(() => {
      syncItinerary(plannedKey ? plannedKey.split(",").map(Number) : []).catch(() => {})
    }, 800)
    return () => window.clearTimeout(t)
  }, [plannedKey])
  const [toast, setToast] = useState("")
  const toastTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    scrollTo({ top: 0, behavior: "smooth" })
  }, [location.pathname])

  const notify = (message: string) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(""), 2600)
  }
  const navigate = (p: Page) =>
    routerNavigate(p === "detail" ? eventPath(1) : PATHS[p])
  const openEvent = (id: number) => routerNavigate(eventPath(id))

  const inPlan = (id: number) => planned.includes(id)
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
    if (inPlan(id)) {
      notify("Already waiting in your weekend!")
      return
    }
    const event = eventById(id)
    if (!event) return
    if (!isWeekendDate(event.dateISO)) {
      notify("That's a weekday adventure—My Weekend plans Saturdays & Sundays.")
      return
    }
    setPlan((p) => ({
      ...p,
      [event.dateISO]: [...(p[event.dateISO] ?? []), { kind: "event", id }],
    }))
    notify(`Adventure unlocked! Added to ${event.date}.`)
  }

  return (
    <div className={`app page-${page}`}>
      <Header page={page} navigate={navigate} savedCount={saved.length} />
      <Routes>
        <Route
          path={PATHS.home}
          element={<Landing navigate={navigate} openEvent={openEvent} />}
        />
        <Route
          path={PATHS.discover}
          element={
            <Discover
              saved={saved}
              plannedIds={planned}
              toggleSave={toggleSave}
              addToPlan={addToPlan}
              openEvent={openEvent}
              navigate={navigate}
            />
          }
        />
        <Route
          path="/events/:id"
          element={
            <EventRoute>
              {(event) => (
                <Detail
                  event={event}
                  saved={saved.includes(event.id)}
                  inPlan={inPlan(event.id)}
                  toggleSave={() => toggleSave(event.id)}
                  addToPlan={() => addToPlan(event.id)}
                  navigate={navigate}
                  notify={notify}
                  openEvent={openEvent}
                />
              )}
            </EventRoute>
          }
        />
        <Route
          path={PATHS.planner}
          element={
            <Planner
              plan={plan}
              setPlan={setPlan}
              openEvent={openEvent}
              navigate={navigate}
              notify={notify}
            />
          }
        />
        <Route
          path={PATHS.generator}
          element={
            <Generator
              savePlan={(ids) => {
                const sat = toISODate(upcomingWeekend().saturday)
                setPlan((p) => ({
                  ...p,
                  [sat]: [
                    ...(p[sat] ?? []).filter((i) => i.kind === "custom"),
                    ...ids.map((id) => ({ kind: "event" as const, id })),
                  ],
                }))
                notify("Your generated weekend is saved!")
              }}
              navigate={navigate}
            />
          }
        />
        <Route
          path={PATHS.friends}
          element={
            <Friends
              plan={plan}
              notify={notify}
              plannedIds={planned}
              addToPlan={addToPlan}
              openEvent={openEvent}
            />
          }
        />
        <Route path={PATHS.map} element={<MapPage openEvent={openEvent} />} />
        <Route
          path={PATHS.profile}
          element={
            <Profile saved={saved} openEvent={openEvent} navigate={navigate} />
          }
        />
        <Route
          path="/shared"
          element={
            <SharedPlan
              plan={plan}
              setPlan={setPlan}
              navigate={navigate}
              openEvent={openEvent}
              notify={notify}
            />
          }
        />
        <Route path="/staff" element={<Staff notify={notify} />} />
        {import.meta.env.DEV && <Route path="/__mascot" element={<MascotGallery />} />}
        <Route path="*" element={<Navigate to={PATHS.home} replace />} />
      </Routes>
      <MobileNav page={page} navigate={navigate} />
      {toast && <Toast message={toast} />}
    </div>
  )
}
