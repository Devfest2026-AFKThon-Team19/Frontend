import { Link } from 'react-router'
import type { ApplicationStatus, ApplicationSummaryResponse } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatCompanyPosition, formatDeadline } from './formatters'

type ApplicationRowProps = {
  application: ApplicationSummaryResponse
  isUpdating: boolean
  onMarkSubmitted: (id: number) => void
}

function ddayBadgeClass(daysLeft?: number | null): string {
  if (daysLeft == null) {
    return 'border-border bg-muted text-muted-foreground'
  }
  if (daysLeft < 0) {
    return 'border-border bg-muted text-muted-foreground'
  }
  if (daysLeft <= 3) {
    return 'border-destructive/40 bg-destructive/10 text-destructive'
  }
  return 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
}

function statusBadgeClass(status: ApplicationStatus): string {
  switch (status) {
    case 'ANALYZED':
      return 'border-border bg-secondary text-secondary-foreground'
    case 'DRAFTED':
      return 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
    case 'SUBMITTED':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
  }
}

export function ApplicationRow({
  application,
  isUpdating,
  onMarkSubmitted,
}: ApplicationRowProps) {
  const title = formatCompanyPosition(application.companyName, application.positionTitle)
  const formattedDeadline = formatDeadline(application.deadline)
  const isSubmitted = application.status === 'SUBMITTED'

  return (
    <li className="min-w-0">
      <Card size="sm" className="min-w-0">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 font-semibold ${ddayBadgeClass(application.daysLeft)}`}
              >
                {application.ddayLabel}
              </span>
              {formattedDeadline && (
                <span className="text-muted-foreground">{formattedDeadline}</span>
              )}
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 font-medium ${statusBadgeClass(application.status)}`}
              >
                {application.statusLabel}
              </span>
            </div>

            <Link
              to={`/applications/${application.id}`}
              className="block break-words text-base font-semibold text-foreground underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-ring"
            >
              {title}
            </Link>

            <p className="text-xs text-muted-foreground">문항 {application.questionCount}개</p>
          </div>

          {!isSubmitted && (
            <div className="shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                disabled={isUpdating}
                aria-busy={isUpdating}
                onClick={() => onMarkSubmitted(application.id)}
              >
                제출 완료로 표시
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </li>
  )
}
