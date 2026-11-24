import { describe, expect, it } from "vitest"
import { PALETTE, framesFor, type MascotMood, type MascotState } from "./Mascot"

const states: MascotState[] = ["idle", "walk", "wave", "celebrate", "sleep", "think"]
const moods: MascotMood[] = ["happy", "wink", "surprised", "sleepy", "curious"]

describe("Pip mascot sprite", () => {
  it("every frame is exactly 16×20 and only uses palette colours", () => {
    for (const st of states)
      for (const mood of moods)
        for (const { rows: frame, lift } of framesFor(st, mood)) {
          expect(frame).toHaveLength(20)
          expect(lift).toBeLessThanOrEqual(2)
          for (const row of frame) {
            expect(row).toHaveLength(16)
            for (const ch of row) expect(ch === "." || ch in PALETTE, `${st}/${mood} '${ch}'`).toBe(true)
          }
        }
  })

  it("keeps head proportions identical across frames (hat + face never move sideways)", () => {
    for (const st of states) {
      const frames = framesFor(st)
      const hatCols = (f: string[]) =>
        f.map((r) => r.indexOf("b")).filter((i) => i >= 0)[0]
      const ref = hatCols(frames[0].rows)
      for (const f of frames) expect(hatCols(f.rows)).toBe(ref)
    }
  })

  it("is left-right symmetric in the face for the neutral pose", () => {
    const f = framesFor("idle")[0].rows
    const faceRows = f.slice(6, 13)
    for (const r of faceRows) {
      const masked = r.replace(/[ewmkSs]/g, "x")
      expect(masked).toBe([...masked].reverse().join(""))
    }
  })
})
