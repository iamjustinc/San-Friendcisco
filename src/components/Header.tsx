import type { Page } from "@/types"
import { Button } from "./Button"
import { Logo } from "./Logo"

export function Header({
  page,
  navigate,
  savedCount,
}: {
  page: Page
  navigate: (p: Page) => void
  savedCount: number
}) {
  const links: [string, Page][] = [
    ["Discover", "discover"],
    ["My Weekend", "planner"],
    ["Map", "map"],
    ["Friends", "friends"],
    ["Saved", "profile"],
  ]
  return (
    <header className="topbar">
      <Logo onClick={() => navigate("home")} />
      <nav className="desktop-nav">
        {links.map(([label, p]) => (
          <button
            className={page === p ? "active" : ""}
            onClick={() => navigate(p)}
            key={p}
          >
            {label}
            {label === "Saved" && savedCount > 0 && <b>{savedCount}</b>}
          </button>
        ))}
      </nav>
      <Button onClick={() => navigate("generator")}>
        Plan My Weekend <span>→</span>
      </Button>
      <button
        className="avatar mini"
        onClick={() => navigate("profile")}
        aria-label="Open profile"
      >
        M
      </button>
    </header>
  )
}
