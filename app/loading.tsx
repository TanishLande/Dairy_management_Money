export default function Loading() {
  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      {/* Top slim indeterminate loading bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 overflow-hidden bg-primary/10">
        <div className="h-full w-1/3 bg-primary animate-[shimmer_1.5s_infinite_linear] rounded-full" />
      </div>

      {/* Lightweight non-jarring header placeholder */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div className="space-y-2">
          <div className="h-7 w-44 rounded-md bg-muted/60 animate-pulse" />
          <div className="h-4 w-64 rounded-md bg-muted/40 animate-pulse" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-28 rounded-md bg-muted/50 animate-pulse" />
        </div>
      </div>

      {/* Responsive card placeholders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-xl border border-border/50 bg-card/40 p-4 space-y-3 animate-pulse"
          >
            <div className="h-4 w-20 rounded bg-muted/50" />
            <div className="h-6 w-32 rounded bg-muted/70" />
          </div>
        ))}
      </div>

      {/* Body placeholder */}
      <div className="h-64 rounded-xl border border-border/40 bg-card/30 p-5 space-y-4 animate-pulse">
        <div className="h-5 w-36 rounded bg-muted/50" />
        <div className="space-y-2">
          <div className="h-4 w-full rounded bg-muted/30" />
          <div className="h-4 w-5/6 rounded bg-muted/30" />
          <div className="h-4 w-4/6 rounded bg-muted/30" />
        </div>
      </div>
    </div>
  )
}
