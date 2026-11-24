import { Mascot, type MascotMood, type MascotState } from "@/components/Mascot"

/** Dev-only sprite sheet for reviewing Pip (route: /__mascot, not in production). */
export function MascotGallery() {
  const states: MascotState[] = ["idle", "walk", "wave", "celebrate", "sleep", "think"]
  const moods: MascotMood[] = ["happy", "wink", "surprised", "sleepy", "curious"]
  return (
    <main className="page" style={{ display: "grid", gap: 28 }}>
      <h1>Pip sprite sheet</h1>
      <section style={{ display: "flex", gap: 28, flexWrap: "wrap", alignItems: "end" }}>
        {states.map((s) => (
          <figure key={s} style={{ textAlign: "center" }}>
            <Mascot state={s} scale={5} />
            <figcaption>{s}</figcaption>
          </figure>
        ))}
      </section>
      <section style={{ display: "flex", gap: 28, flexWrap: "wrap", alignItems: "end" }}>
        {moods.map((m) => (
          <figure key={m} style={{ textAlign: "center" }}>
            <Mascot mood={m} scale={4} />
            <figcaption>{m}</figcaption>
          </figure>
        ))}
      </section>
      <section style={{ display: "flex", gap: 20, alignItems: "end" }}>
        {([1, 2, 3, 4, 5] as const).map((sc) => (
          <Mascot key={sc} scale={sc} state="walk" />
        ))}
      </section>
    </main>
  )
}
