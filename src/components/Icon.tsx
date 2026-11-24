export const Icon = ({ name, size = 20 }: { name: string; size?: number }) => {
  const paths: Record<string, React.ReactNode> = {
    explore: (
      <>
        <path d="M8 2h8v2h4v4h2v8h-2v4h-4v2H8v-2H4v-4H2V8h2V4h4z" />
        <path d="m15 7-2 6-6 4 4-7z" />
      </>
    ),
    map: (
      <>
        <path d="M2 5h3V3h5v2h4V3h3v2h5v16h-3v-2h-5v2h-4v-2H7v2H2z" />
        <path d="M8 4v15M15 4v15M3 9h5m7 6h6" />
      </>
    ),
    weekend: (
      <>
        <path d="M4 4h3V2h3v2h4V2h3v2h3v3h2v15H2V7h2z" />
        <path d="M3 9h18M7 13h3v3H7zm7 0h3v3h-3z" />
      </>
    ),
    friends: (
      <>
        <path d="M5 3h7v2h2v6h-2v2H5v-2H3V5h2zM2 17h3v-2h7v2h3v5H2z" />
        <path d="M16 5h4v2h2v5h-2v2h-4m1 2h3v2h2v4h-5" />
      </>
    ),
    user: (
      <path d="M8 2h8v2h2v8h-2v2H8v-2H6V4h2zM5 17h3v-2h8v2h3v2h2v3H3v-3h2z" />
    ),
    search: (
      <>
        <path d="M7 3h8v2h3v3h2v7h-2v3h-3v2H7v-2H4v-3H2V8h2V5h3z" />
        <path d="m17 17 5 5" />
      </>
    ),
    heart: (
      <path d="M4 4h5v2h2v2h2V6h2V4h5v2h2v7h-2v3h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4v-3H2V6h2z" />
    ),
    arrow: <path d="M2 10h13V6h3v3h2v2h2v2h-2v2h-2v3h-3v-4H2z" />,
    pin: (
      <>
        <path d="M8 2h8v2h3v3h2v7h-2v3h-2v2h-2v3H9v-3H7v-2H5v-3H3V7h2V4h3z" />
        <path d="M10 7h4v2h2v4h-2v2h-4v-2H8V9h2z" />
      </>
    ),
    share: (
      <>
        <path d="M16 2h6v6h-6zM2 9h7v7H2zm14 7h6v6h-6z" />
        <path d="m9 11 7-5M9 14l7 5" />
      </>
    ),
    grid: <path d="M2 2h8v8H2zm12 0h8v8h-8zM2 14h8v8H2zm12 0h8v8h-8z" />,
    close: (
      <path d="M4 2h4v4h2v2h4V6h2V2h4v6h-2v2h-2v4h2v2h2v6h-4v-4h-2v-2h-4v2H8v4H4v-6h2v-2h2v-4H6V8H4z" />
    ),
  }
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="butt"
      strokeLinejoin="miter"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}
