import type { VibeKey } from "@/data/events"

export type VibeId = VibeKey | "surprise"

export type Vibe = {
  id: VibeId
  label: string
  icon: string
  color: string
  ink: string
  blurb: string
  /** Little pixel decorations shown on the vibe card. */
  deco: string[]
}

/** Each vibe's personality: copy, colour and tiny pixel decorations. */
export const VIBES: Vibe[] = [
  { id: "cozy", label: "Cozy & Chill", icon: "☁", color: "#BBDFFF", ink: "#2f5a85", blurb: "Warm drinks, quiet corners, slow mornings.", deco: ["☕", "📚", "☁"] },
  { id: "artsy", label: "Artsy Adventure", icon: "◌", color: "#FFC5A1", ink: "#8a4520", blurb: "Galleries, workshops and things made by hand.", deco: ["🎨", "◌", "✎"] },
  { id: "foodie", label: "Foodie Day", icon: "🍓", color: "#FFE69A", ink: "#7a5a00", blurb: "Brunch, bakeries and a very full tummy.", deco: ["🍓", "🥐", "🍜"] },
  { id: "main", label: "Main Character Energy", icon: "✦", color: "#FFB7CE", ink: "#9b2c55", blurb: "Iconic views, photo spots and a little sparkle.", deco: ["✦", "📸", "🌉"] },
  { id: "outdoorsy", label: "Outdoorsy", icon: "🌿", color: "#B8E8D0", ink: "#2c6a4c", blurb: "Trails, waterfronts and fresh fog air.", deco: ["🌿", "⛰", "🚲"] },
  { id: "surprise", label: "Surprise Me", icon: "⚄", color: "#C9B6FF", ink: "#4b3a8a", blurb: "A delightfully random mix—roll the dice!", deco: ["⚄", "?", "✧"] },
]

export const vibeById = (id: VibeId) => VIBES.find((v) => v.id === id) ?? VIBES[0]

/** Map legacy labels like "Cozy & Chill ☁" to a vibe id. */
export const vibeFromLabel = (label: string): VibeId =>
  VIBES.find((v) => label.startsWith(v.label))?.id ?? "surprise"
