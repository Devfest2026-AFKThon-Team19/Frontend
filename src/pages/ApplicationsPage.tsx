import { Link } from 'react-router'
import { toast } from 'sonner'
import { useApplications, useUpdateStatus } from '@/api/applications'
import { problemMessage } from '@/api/client'
import { AppHeader } from '@/components/AppHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ApplicationRow } from '@/features/applications/ApplicationRow'

export function ApplicationsPage() {
  const applicationsQuery = useApplications()
  const updateStatus = useUpdateStatus()
  const pendingId = updateStatus.isPending ? updateStatus.variables?.id : undefined

  const handleMarkSubmitted = (id: number) => {
    updateStatus.mutate(
      { id, status: 'SUBMITTED' },
      {
        onError: (error) => {
          toast.error(problemMessage(error))
        },
      },
    )
  }

  return (
    <div className="min-h-svh bg-background">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:py-8">
        <header className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">지원 현황</h1>
          <p className="text-sm text-muted-foreground">
            분석한 공고와 진행 상태를 마감일 순으로 확인하세요.
          </p>
        </header>

        {applicationsQuery.isPending && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            지원 현황을 불러오는 중이에요…
          </p>
        )}

        {applicationsQuery.isError && (
          <div
            role="alert"
            className="flex flex-col items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
          >
            <p className="whitespace-pre-wrap break-words">
              {problemMessage(applicationsQuery.error)}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void applicationsQuery.refetch()}
            >
              다시 시도
            </Button>
          </div>
        )}

        {applicationsQuery.isSuccess && applicationsQuery.data.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
              <p className="text-sm text-muted-foreground">아직 분석한 공고가 없어요</p>
              <Button asChild>
                <Link to="/">공고 분석하러 가기</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {applicationsQuery.isSuccess && applicationsQuery.data.length > 0 && (
          <ul className="flex flex-col gap-3">
            {applicationsQuery.data.map((application) => (
              <ApplicationRow
                key={application.id}
                application={application}
                isUpdating={pendingId === application.id}
                onMarkSubmitted={handleMarkSubmitted}
              />
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
