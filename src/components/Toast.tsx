export function Toast({ message }: { message: string }) {
  return (
    <div className="toast">
      <span>✦</span>
      {message}
    </div>
  )
}
