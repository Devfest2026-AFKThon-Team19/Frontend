import type { ApplicationResponse } from '@/api/types'
import { formatDeadline, headerTitle } from './format'

export function CoachingHeader({ app }: { app: ApplicationResponse }) {
  const deadline = formatDeadline(app.deadline)
  return (
    <header className="flex flex-col gap-2">
      <h1 className="text-xl font-bold break-keep">{headerTitle(app)}</h1>
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-md bg-primary px-2 py-0.5 font-semibold text-primary-foreground">
          {app.ddayLabel}
        </span>
        {deadline && <span className="text-muted-foreground">마감 {deadline}</span>}
      </p>
    </header>
  )
}
