export function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="logo"
      onClick={onClick}
      aria-label="San Friendcisco home"
    >
      <span className="logo-mark">SF</span>
      <span>
        San <i>Friend</i>cisco
      </span>
    </button>
  )
}
