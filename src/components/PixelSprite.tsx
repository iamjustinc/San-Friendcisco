import type { Category } from "@/types"

/**
 * Hand-made 10×10 pixel-art sprites, rendered as crisp SVG rects.
 * Each row is a string; each character maps to a palette colour ("." = empty).
 */
type Sprite = { rows: string[]; palette: Record<string, string> }

const INK = "#383447"

export const SPRITES: Record<Category, Sprite> = {
  "Food & Drinks": {
    // steaming coffee cup
    rows: [
      "...w..w...",
      "..w..w....",
      "...w..w...",
      ".kkkkkkk..",
      ".kccccckkk",
      ".kccccck.k",
      ".kccccckkk",
      ".kccccck..",
      "..kkkkk...",
      ".kkkkkkk..",
    ],
    palette: { k: INK, c: "#c98a5a", w: "#ffffff" },
  },
  Music: {
    // double note
    rows: [
      "...kkkkkk.",
      "...kkkkkk.",
      "...k....k.",
      "...k....k.",
      "...k....k.",
      ".ppk..ppk.",
      "pppk.pppk.",
      "ppp..ppp..",
      ".p....p...",
      "..........",
    ],
    palette: { k: INK, p: "#8a6cf0" },
  },
  Art: {
    // palette with paint dots
    rows: [
      "..kkkkk...",
      ".kyyyyykk.",
      "kyryyybyk.",
      "kyyyyyyyyk",
      "kygyy..yyk",
      "kyyy...yk.",
      "kypyyyyk..",
      ".kyyyyyk..",
      "..kkkkk...",
      "..........",
    ],
    palette: { k: INK, y: "#ffe2b8", r: "#e46c99", b: "#5f8fd1", g: "#3c9a6e", p: "#8a6cf0" },
  },
  Outdoors: {
    // pine tree on a hill
    rows: [
      "....gg....",
      "...gggg...",
      "..gggggg..",
      "...gggg...",
      "..gggggg..",
      ".gggggggg.",
      "....bb....",
      "....bb....",
      "mmmmmmmmmm",
      "mmmmmmmmmm",
    ],
    palette: { g: "#3c9a6e", b: "#8a5a3a", m: "#b8e8d0" },
  },
  Nightlife: {
    // moon and stars
    rows: [
      "s.......s.",
      "...yyy....",
      "..yy......",
      ".yy....s..",
      ".yy.......",
      ".yy.......",
      "..yy....s.",
      "...yyy....",
      "s.........",
      "....s.....",
    ],
    palette: { y: "#ffd75e", s: "#e46c99" },
  },
  Markets: {
    // striped market stall
    rows: [
      ".rwrwrwrw.",
      "rwrwrwrwrw",
      "kkkkkkkkkk",
      ".k......k.",
      ".k.oo.a.k.",
      ".k.oo.aak.",
      ".kkkkkkkk.",
      ".kbbbbbbk.",
      ".k......k.",
      "..........",
    ],
    palette: { r: "#e46c99", w: "#ffffff", k: INK, o: "#ffb347", a: "#3c9a6e", b: "#c98a5a" },
  },
  Wellness: {
    // lotus
    rows: [
      "..........",
      "....p.....",
      "...ppp....",
      "...ppp....",
      ".p.ppp.p..",
      ".pp.p.pp..",
      "..ppppp...",
      "gggggggggg",
      ".gggggggg.",
      "..........",
    ],
    palette: { p: "#ffb7ce", g: "#3c9a6e" },
  },
  Community: {
    // two friends
    rows: [
      "..........",
      ".yy....pp.",
      ".yy....pp.",
      "..........",
      "bbbb..mmmm",
      "bbbb..mmmm",
      "bbbb..mmmm",
      ".b.b...m.m",
      ".b.b...m.m",
      "..........",
    ],
    palette: { y: "#f2c49b", p: "#c98a5a", b: "#5f8fd1", m: "#e46c99" },
  },
  "Hidden Gems": {
    // sparkling gem
    rows: [
      "s........s",
      "..kkkkkk..",
      ".kwccccck.",
      "kwccccccck",
      "kkkkkkkkkk",
      ".kccccck..",
      "..kccck...",
      "...kck....",
      "....k...s.",
      ".s........",
    ],
    palette: { k: INK, c: "#c9b6ff", w: "#ffffff", s: "#ffd75e" },
  },
}

export function PixelSprite({
  category,
  size = 40,
  className = "",
}: {
  category: Category
  size?: number
  className?: string
}) {
  const sprite = SPRITES[category]
  return (
    <svg
      className={`pixel-sprite ${className}`}
      width={size}
      height={size}
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {sprite.rows.flatMap((row, y) =>
        [...row].map((ch, x) =>
          ch === "." ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={sprite.palette[ch]} />
          ),
        ),
      )}
    </svg>
  )
}

/** A tiny pixel San Francisco skyline (painted ladies, Transamerica, bridge). */
export function PixelSkyline() {
  return (
    <div className="pixel-skyline" aria-hidden="true">
      <span className="psk-cloud c1" />
      <span className="psk-cloud c2" />
      <span className="psk-bridge">
        <i />
        <i />
      </span>
      <span className="psk-tower" />
      <span className="psk-house h1" />
      <span className="psk-house h2" />
      <span className="psk-house h3" />
      <span className="psk-house h4" />
      <span className="psk-car" />
      <span className="psk-hill" />
    </div>
  )
}
