import type { Page } from "@/types"

export const PATHS: Record<Exclude<Page, "detail">, string> = {
  home: "/",
  discover: "/discover",
  planner: "/weekend",
  generator: "/plan",
  friends: "/friends",
  map: "/map",
  profile: "/profile",
}

export const eventPath = (id: number) => `/events/${id}`

export function pageFromPath(pathname: string): Page {
  if (pathname.startsWith("/events/")) return "detail"
  const hit = (Object.entries(PATHS) as [Page, string][]).find(
    ([, p]) => p === pathname,
  )
  return hit ? hit[0] : "home"
}
