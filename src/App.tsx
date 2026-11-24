import { useEffect, useRef, useState } from "react"
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom"
import type { ReactNode } from "react"
import type { EventItem, Page, Schedule } from "@/types"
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

/** Resolves /events/:id to a sample event, or redirects to Discover. */
function EventRoute({ children }: { children: (e: EventItem) => ReactNode }) {
  const event = eventById(Number(useParams().id))
  return event ? children(event) : <Navigate to={PATHS.discover} replace />
}

export default function App() {
  const location = useLocation()
  const routerNavigate = useNavigate()
  const page = pageFromPath(location.pathname)

  const [saved, setSaved] = useStoredState<number[]>("sf-saved", [2, 6])
  const [schedule, setSchedule] = useStoredState<Schedule>("sf-plan", {
    saturday: [2, 1, 3],
    sunday: [5],
  })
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

  const inPlan = (id: number) =>
    schedule.saturday.includes(id) || schedule.sunday.includes(id)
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
    const day = eventById(id)?.date.startsWith("Sun") ? "sunday" : "saturday"
    setSchedule((s) => ({ ...s, [day]: [...s[day], id] }))
    notify(
      `Adventure unlocked! Added to ${day === "sunday" ? "Sunday" : "Saturday"}.`,
    )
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
              schedule={schedule}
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
              schedule={schedule}
              setSchedule={setSchedule}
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
                setSchedule((s) => ({ ...s, saturday: ids }))
                notify("Your generated weekend is saved!")
              }}
              navigate={navigate}
            />
          }
        />
        <Route path={PATHS.friends} element={<Friends notify={notify} />} />
        <Route path={PATHS.map} element={<MapPage openEvent={openEvent} />} />
        <Route
          path={PATHS.profile}
          element={
            <Profile saved={saved} openEvent={openEvent} navigate={navigate} />
          }
        />
        <Route path="*" element={<Navigate to={PATHS.home} replace />} />
      </Routes>
      <MobileNav page={page} navigate={navigate} />
      {toast && <Toast message={toast} />}
    </div>
  )
}
