import { useState } from 'react'
import { useCreateDrafts } from '@/api/applications'
import { problemMessage } from '@/api/client'
import type { ApplicationResponse } from '@/api/types'
import { Button } from '@/components/ui/button'
import { DraftSection } from '@/features/drafts/DraftSection'
import { toAnswers } from './answers'
import { coachingPlaceholder } from './format'
import { Section } from './Section'

/** 마운트 시점의 저장된 답으로 초기화한다. 부모가 `key={app.id}`로 렌더링한다. */
export function CoachingForm({ app }: { app: ApplicationResponse }) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(app.coachingQuestions.map((q) => [q.id, q.answer ?? ''])),
  )
  const drafts = useCreateDrafts(app.id)

  const submit = () => {
    drafts.mutate({
      answers: toAnswers(
        app.coachingQuestions.map((q) => q.id),
        values,
      ),
    })
  }

  return (
    <>
      <Section id="coaching-title" title="코칭 질문">
        {app.coachingQuestions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            더 채울 질문이 없어요. 바로 초안을 볼 수 있어요.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            답한 내용은 초안의 근거가 돼요. 빈 칸은 그대로 두어도 괜찮아요.
          </p>
        )}
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          {app.coachingQuestions.map((q) => (
            <textarea
              key={q.id}
              name={q.id}
              aria-label={coachingPlaceholder(q)}
              placeholder={coachingPlaceholder(q)}
              value={values[q.id] ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, [q.id]: e.target.value }))}
              rows={3}
              className="field-sizing-content min-h-20 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
            />
          ))}
          <Button type="submit" size="lg" className="w-full" disabled={drafts.isPending}>
            초안 보기
          </Button>
          {drafts.isPending && (
            <p role="status" className="text-sm text-muted-foreground">
              초안 예시를 만들고 있어요 (최대 30초)
            </p>
          )}
          {drafts.isError && !drafts.isPending && (
            <p role="alert" className="text-sm whitespace-pre-line text-destructive">
              {problemMessage(drafts.error)}
            </p>
          )}
        </form>
      </Section>
      <DraftSection questions={app.questions} drafts={app.drafts} />
    </>
  )
}
