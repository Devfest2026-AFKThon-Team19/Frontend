import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useApplication } from '@/api/applications'
import { problemMessage } from '@/api/client'
import { AppHeader } from '@/components/AppHeader'
import { CoachingForm } from '@/features/coaching/CoachingForm'
import { CoachingHeader } from '@/features/coaching/CoachingHeader'
import { ExperienceCards } from '@/features/coaching/ExperienceCards'
import { QuestionList } from '@/features/coaching/QuestionList'
import { RequirementList } from '@/features/coaching/RequirementList'

// Owner: FE-B
export function CoachingPage() {
  const { id } = useParams()
  const appId = Number(id)
  const query = useApplication(appId)
  const navigate = useNavigate()
  const notFound = query.error?.status === 404

  // errors.md: 404 → 토스트를 띄우고 지원 현황으로 이동
  useEffect(() => {
    if (!notFound) return
    toast.error(problemMessage(query.error ?? undefined))
    navigate('/applications', { replace: true })
  }, [notFound, query.error, navigate])

  return (
    <div className="min-h-svh bg-background">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-6">
        {query.isPending && <p className="text-muted-foreground">불러오는 중…</p>}
        {query.isError && !notFound && (
          <p role="alert" className="whitespace-pre-line text-destructive">
            {problemMessage(query.error)}
          </p>
        )}
        {query.data && (
          <>
            <CoachingHeader app={query.data} />
            <QuestionList questions={query.data.questions} />
            <RequirementList requirements={query.data.requirements} cards={query.data.cards} />
            <ExperienceCards cards={query.data.cards} />
            <CoachingForm key={query.data.id} app={query.data} />
          </>
        )}
      </main>
    </div>
  )
}
