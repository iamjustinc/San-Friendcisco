export function PixelPal({
  kind = "walker",
}: {
  kind?: "walker" | "artist" | "friend"
}) {
  return (
    <span className={`pixel-pal pixel-pal-${kind}`} aria-hidden="true">
      <i className="pixel-pal-hair" />
      <i className="pixel-pal-head" />
      <i className="pixel-pal-body" />
      <i className="pixel-pal-feet" />
      <b>✦</b>
    </span>
  )
}
