import { Skeleton } from "@/components/ui/skeleton"

const kpiSkeletonItems = [0, 1, 2, 3, 4]
const financialSkeletonItems = [0, 1, 2, 3]
const cycleSkeletonItems = [0, 1, 2]
const cycleStatSkeletonItems = [0, 1, 2, 3]

export default function AppLoading() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          <Skeleton className="h-3 w-32" />
        </div>
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpiSkeletonItems.map((index) => (
          <div
            key={index}
            className="flex flex-col justify-between rounded-xl border border-t-[3px] border-t-primary/30 bg-card p-5 shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-9 rounded-lg" />
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="grid gap-3 md:grid-cols-4">
          {financialSkeletonItems.map((index) => (
            <div
              key={index}
              className="rounded-2xl border border-l-[3px] border-l-primary/30 bg-card p-4 shadow-sm"
            >
              <Skeleton className="h-3 w-16" />
              <Skeleton className="mt-2 h-6 w-24" />
            </div>
          ))}
        </div>
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="mt-2 h-3 w-72 max-w-full" />
          <Skeleton className="mt-5 h-[280px] w-full" />
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {cycleSkeletonItems.map((index) => (
            <div
              key={index}
              className="flex min-h-[258px] flex-col rounded-xl border border-l-[4px] border-l-primary/30 bg-card p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {cycleStatSkeletonItems.map((statIndex) => (
                  <div key={statIndex} className="rounded-lg bg-muted/40 p-3">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="mt-2 h-5 w-12" />
                  </div>
                ))}
              </div>
              <div className="mt-auto pt-6">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-1 h-7 w-32" />
                <Skeleton className="mt-4 h-2.5 w-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
