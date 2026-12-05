import type { JSX } from 'react'
import type { DraftResponse, QuestionResponse } from '@/api/types'
import { DraftCard } from './DraftCard'

export function DraftSection({
  questions,
  drafts,
}: {
  questions: QuestionResponse[]
  drafts: DraftResponse[]
}): JSX.Element | null {
  if (drafts.length === 0) return null

  const questionById = new Map(questions.map((question) => [question.id, question]))

  return (
    <section aria-labelledby="draft-section-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <h2 id="draft-section-heading" className="text-lg font-semibold tracking-tight">
          초안 예시
        </h2>
        <p className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
          초안은 예시예요. 내 경험과 말로 고쳐 쓰세요.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {drafts.map((draft, index) => (
          <DraftCard
            key={`${draft.questionId}:${draft.text}`}
            question={questionById.get(draft.questionId)}
            draft={draft}
            index={index}
          />
        ))}
      </div>
    </section>
  )
}
