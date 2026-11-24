import { useEffect, useState } from "react"

/**
 * Pip — San Friendcisco's explorer mascot.
 *
 * A 16×20 pixel sprite assembled from shared parts (hat, face, body, legs)
 * so every pose keeps identical proportions. Rendered as crisp SVG rects and
 * scaled by whole numbers only, so it never blurs. Animations are a handful
 * of hand-placed frames on a slow timer; with prefers-reduced-motion the
 * first frame is shown and nothing moves.
 */

export type MascotState = "idle" | "walk" | "wave" | "celebrate" | "sleep" | "think"
export type MascotMood = "happy" | "wink" | "surprised" | "sleepy" | "curious"

const W = 16
const H = 20

export const PALETTE: Record<string, string> = {
  o: "#3b3350", // outline ink
  H: "#b8a3f4", // hat
  h: "#dccfff", // hat shine
  B: "#9d86e8", // hat brim
  b: "#ff8fb6", // hat band
  s: "#ffe2cf", // skin
  S: "#f6c8b0", // skin shade
  k: "#ffa3c0", // blush
  e: "#3b3350", // eyes
  w: "#ffffff", // eye shine
  m: "#e0577f", // mouth
  c: "#fff6e3", // shirt
  C: "#efdcbc", // shirt shade
  r: "#ff8fb6", // scarf
  y: "#ffd75e", // star pin
  P: "#7fd3ae", // backpack
  l: "#6d5aa6", // trousers
  D: "#8b5e3c", // boots
}

/* ── Parts (every row is exactly 16 chars) ─────────────────── */
const HAT = [
  "......oooo......",
  "....ooHHhHoo....",
  "...oHHHHHHhHo...",
  "...oHHHHHHHHo...",
  "..obbbbbbbybbo..",
  ".oBBBBBBBBBBBBo.",
]
/** Face rows sit between outline columns 2 and 13 (10 px inside). */
const face = (inner: string) => `..o${inner}o..`
const FACE_TOP = face("ssssssssss")
const CHEEKS = face("skssssssks")
const JAW = "...oSssssssSo..."

const EYES: Record<string, [string, string]> = {
  open: ["sswesswess", "sseesseess"],
  blink: ["ssssssssss", "sseesseess"],
  happy: ["ssessssess", "sesesseses"],
  wink: ["sswessssss", "sseesseess"],
  look: ["ssewssewss", "sseesseess"], // shine on the other side = glancing
}
const MOUTH: Record<string, string> = {
  smile: "ssssmmssss",
  grin: "sssmeemsss",
  open: "ssssees sss".replace(" ", ""),
  flat: "ssssSSssss",
}

/** Chin outline, with optional raised hands beside it. */
const CHIN = {
  plain: "....oooooooo....",
  left: "..osoooooooo....",
  both: "..osoooooooso...",
}
/** Torso rows (scarf, shirt ×2, hem). Arms vary by pose. */
const TORSO = {
  down: ["...orrrrrrroPo..", ".osocccccccoPo..", ".osocccCcccoPo..", "..ooccCCCCcoo..."],
  waveA: [".ocorrrrrrroPo..", "..oocccccccoPo..", "...occcCcccoPo..", "...occCCCCcoo..."],
  waveB: ["oscorrrrrrroPo..", ".ooocccccccoPo..", "...occcCcccoPo..", "...occCCCCcoo..."],
  cheer: [".ocorrrrrrroco..", "..oocccccccoo...", "...occcCcccoPo..", "...occCCCCcoo..."],
}

const LEGS = {
  stand: ["....olo..olo....", "....olo..olo....", "...oDDo..oDDo..."],
  stepA: ["....olo..olo....", "...olo....olo...", "..oDDo....oDDo.."],
  hop: ["....olo..olo....", "...oDDo..oDDo...", "................"],
}

type Pose = {
  eyes: keyof typeof EYES
  mouth: keyof typeof MOUTH
  torso: keyof typeof TORSO
  legs: keyof typeof LEGS
  chin?: keyof typeof CHIN
  /** Pixels to raise the whole sprite (hops). */
  lift?: number
}

/** A frame: 20 rows of 16 chars, plus how far it is lifted. */
export type Frame = { rows: string[]; lift: number }

function build({ eyes, mouth, torso, legs, chin = "plain", lift = 0 }: Pose): Frame {
  const [e1, e2] = EYES[eyes]
  return {
    rows: [...HAT, FACE_TOP, face(e1), face(e2), CHEEKS, face(MOUTH[mouth]), JAW, CHIN[chin], ...TORSO[torso], ...LEGS[legs]],
    lift,
  }
}

const moodEyes = (mood: MascotMood): keyof typeof EYES =>
  mood === "wink" ? "wink" : mood === "sleepy" ? "blink" : mood === "curious" ? "look" : "open"
const moodMouth = (mood: MascotMood): keyof typeof MOUTH =>
  mood === "surprised" ? "open" : mood === "sleepy" ? "flat" : mood === "wink" ? "grin" : "smile"

/** Frames for a state + mood. Exported for tests. */
export function framesFor(state: MascotState, mood: MascotMood = "happy"): Frame[] {
  const eyes = moodEyes(mood)
  const mouth = moodMouth(mood)
  switch (state) {
    case "walk":
      return [
        build({ eyes, mouth, torso: "down", legs: "stepA" }),
        build({ eyes, mouth, torso: "down", legs: "stand", lift: 1 }),
        build({ eyes, mouth, torso: "down", legs: "stepA" }),
        build({ eyes, mouth, torso: "down", legs: "stand", lift: 1 }),
      ]
    case "wave":
      return [
        build({ eyes, mouth: "grin", torso: "waveA", legs: "stand", chin: "left" }),
        build({ eyes, mouth: "grin", torso: "waveB", legs: "stand" }),
      ]
    case "celebrate":
      return [
        build({ eyes: "happy", mouth: "grin", torso: "cheer", legs: "stand", chin: "both" }),
        build({ eyes: "happy", mouth: "grin", torso: "cheer", legs: "hop", chin: "both", lift: 2 }),
      ]
    case "sleep":
      return [build({ eyes: "blink", mouth: "flat", torso: "down", legs: "stand" })]
    case "think":
      return [build({ eyes: "look", mouth: "flat", torso: "down", legs: "stand" })]
    default:
      return [build({ eyes, mouth, torso: "down", legs: "stand" })]
  }
}
/** Blink frame for idle states. */
const blinkFrame = (mood: MascotMood) => build({ eyes: "blink", mouth: moodMouth(mood), torso: "down", legs: "stand" })

const FPS: Record<MascotState, number> = { idle: 0, walk: 5, wave: 3, celebrate: 4, sleep: 0, think: 0 }

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  )
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    if (!mq) return
    const on = () => setReduced(mq.matches)
    mq.addEventListener?.("change", on)
    return () => mq.removeEventListener?.("change", on)
  }, [])
  return reduced
}

/** Extra headroom above the sprite so hops never clip. */
const HEADROOM = 2

function Sprite({ frame, scale }: { frame: Frame; scale: number }) {
  return (
    <svg
      width={W * scale}
      height={(H + HEADROOM) * scale}
      viewBox={`0 ${-HEADROOM} ${W} ${H + HEADROOM}`}
      shapeRendering="crispEdges"
      className="mascot-svg"
      aria-hidden="true"
    >
      <g transform={`translate(0 ${-frame.lift})`}>
        {frame.rows.flatMap((row, y) =>
          [...row].map((ch, x) =>
            ch === "." ? null : <rect key={`${x}.${y}`} x={x} y={y} width={1} height={1} fill={PALETTE[ch]} />,
          ),
        )}
      </g>
    </svg>
  )
}

export function Mascot({
  state = "idle",
  mood = "happy",
  scale = 3,
  label,
  className = "",
  /** Celebrate/wave a few times, then settle into idle. */
  once = false,
  then = "idle",
}: {
  state?: MascotState
  mood?: MascotMood
  /** Whole-number pixel scale (2 = 32×40px, 3 = 48×60px …). */
  scale?: 1 | 2 | 3 | 4 | 5
  /** Accessible description; omit for decorative use. */
  label?: string
  className?: string
  once?: boolean
  /** State to settle into after a one-shot animation. */
  then?: MascotState
}) {
  const reduced = usePrefersReducedMotion()
  const [current, setCurrent] = useState(state)
  const [frame, setFrame] = useState(0)
  const [blink, setBlink] = useState(false)

  useEffect(() => {
    setCurrent(state)
    setFrame(0)
  }, [state])

  const frames = framesFor(current, mood)
  const fps = reduced ? 0 : FPS[current]

  // Frame stepping
  useEffect(() => {
    if (!fps || frames.length < 2) return
    let ticks = 0
    const id = window.setInterval(() => {
      ticks++
      setFrame((f) => (f + 1) % frames.length)
      if (once && ticks >= frames.length * 3) {
        window.clearInterval(id)
        setCurrent(then)
        setFrame(0)
      }
    }, 1000 / fps)
    return () => window.clearInterval(id)
  }, [fps, frames.length, once, current, then])

  // Occasional blink while idle (and while thinking)
  useEffect(() => {
    if (reduced || !(current === "idle" || current === "think") || mood === "sleepy") return
    let t: number
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true)
        window.setTimeout(() => setBlink(false), 140)
        loop()
      }, 2800 + Math.random() * 2600)
    }
    loop()
    return () => window.clearTimeout(t)
  }, [current, reduced, mood])

  const shown = blink && current === "idle" ? blinkFrame(mood) : frames[frame % frames.length]
  return (
    <span
      className={`mascot is-${current}${reduced ? " is-still" : ""} ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ width: W * scale, height: (H + HEADROOM) * scale }}
    >
      <Sprite frame={shown} scale={scale} />
      {current === "sleep" && (
        <span className="mascot-z" aria-hidden="true">
          z
        </span>
      )}
      {current === "think" && (
        <span className="mascot-think" aria-hidden="true">
          ?
        </span>
      )}
    </span>
  )
}
