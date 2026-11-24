/** Demo friends and invitations (fictional). RSVPs persist in localStorage until a backend exists. */
export type Friend = { name: string; color: string }

export const FRIENDS: Friend[] = [
  { name: "Alex", color: "#FFB7CE" },
  { name: "Jamie", color: "#BBDFFF" },
  { name: "Noor", color: "#FFE69A" },
  { name: "Sam", color: "#B8E8D0" },
  { name: "Priya", color: "#C9B6FF" },
  { name: "Leo", color: "#FFC5A1" },
]

export const friendColor = (name: string) =>
  FRIENDS.find((f) => f.name === name)?.color ?? "#eee"

export type RsvpStatus = "pending" | "going" | "maybe" | "declined"

export type Invitation = {
  id: string
  from: string
  eventId: number
  note: string
  /** Friends who already said yes. */
  attending: string[]
}

export const INVITATIONS: Invitation[] = [
  { id: "inv-picnic", from: "Alex", eventId: 1, note: "Blanket, snacks, golden hour. Say less.", attending: ["Alex", "Sam"] },
  { id: "inv-matcha", from: "Jamie", eventId: 2, note: "Matcha and tiny ceramics? I need a shopping buddy.", attending: ["Jamie"] },
  { id: "inv-bonfire", from: "Sam", eventId: 107, note: "S'mores by the ocean—I'm bringing the good marshmallows.", attending: ["Sam", "Leo", "Noor"] },
  { id: "inv-mural", from: "Noor", eventId: 31, note: "Mural walk then tacos on 24th?", attending: ["Noor", "Priya"] },
  { id: "inv-dumpling", from: "Priya", eventId: 20, note: "Dumpling class on a Tuesday—treat yourself!", attending: ["Priya"] },
  { id: "inv-skate", from: "Leo", eventId: 60, note: "Synthwave skate night. Wobbling is mandatory.", attending: ["Leo", "Alex"] },
]
