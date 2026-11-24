import type { Page } from "@/types"
import { Icon } from "./Icon"

export function MobileNav({
  page,
  navigate,
}: {
  page: Page
  navigate: (p: Page) => void
}) {
  const links: [string, Page, string][] = [
    ["Explore", "discover", "explore"],
    ["Map", "map", "map"],
    ["Weekend", "planner", "weekend"],
    ["Friends", "friends", "friends"],
    ["Profile", "profile", "user"],
  ]
  return (
    <nav className="mobile-nav">
      {links.map(([label, p, icon]) => (
        <button
          key={p}
          className={
            page === p || (page === "detail" && p === "discover")
              ? "active"
              : ""
          }
          onClick={() => navigate(p)}
        >
          <Icon name={icon} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}
