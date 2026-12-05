import { useState } from 'react'
import type { DraftResponse, QuestionResponse } from '@/api/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { countWithoutSpaces, countWithSpaces } from '@/lib/charCount'
import { ORIGIN_LABEL } from '@/lib/labels'
import { DraftSentenceList } from './DraftSentenceList'

type DraftCardProps = {
  question?: QuestionResponse
  draft: DraftResponse
  index: number
}

export function DraftCard({ question, draft, index }: DraftCardProps) {
  const [text, setText] = useState(draft.text)

  const limit = draft.charLimit ?? question?.charLimit ?? null
  const includesSpaces = question?.limitIncludesSpaces ?? true
  const withSpaces = countWithSpaces(text)
  const withoutSpaces = countWithoutSpaces(text)
  const activeCount = includesSpaces ? withSpaces : withoutSpaces
  const isOverLimit = limit != null && activeCount > limit
  const limitBasisLabel = includesSpaces ? '공백 포함' : '공백 제외'
  const secondaryCountText = includesSpaces
    ? `공백 제외 ${withoutSpaces}자`
    : `공백 포함 ${withSpaces}자`

  const questionNumber = question?.order ?? index + 1
  const questionTitle = question?.text ?? `문항 ${questionNumber}`

  return (
    <Card className="min-w-0">
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
            문항 {questionNumber}
          </span>
          {question?.origin === 'DEFAULT' && (
            <span className="inline-flex items-center rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">
              {ORIGIN_LABEL.DEFAULT}
            </span>
          )}
          {draft.shortened && (
            <span className="inline-flex items-center rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-xs text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
              글자 수에 맞춰 다듬었어요
            </span>
          )}
        </div>
        <CardTitle className="whitespace-pre-wrap break-words text-base leading-snug">
          {questionTitle}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="초안 예시"
            aria-label={`문항 ${questionNumber} 초안 예시`}
            rows={6}
            className={`w-full min-w-0 resize-y rounded-lg border bg-background px-3 py-2.5 text-sm leading-relaxed text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:ring-3 ${
              isOverLimit
                ? 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20'
                : 'border-input focus-visible:border-ring focus-visible:ring-ring/50'
            }`}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {limit != null ? (
              <p
                data-testid={`draft-counter-${draft.questionId}`}
                className={
                  isOverLimit ? 'font-semibold text-destructive' : 'font-medium text-foreground'
                }
              >
                {activeCount}/{limit}자 ({limitBasisLabel})
              </p>
            ) : (
              <p
                data-testid={`draft-counter-${draft.questionId}`}
                className="font-medium text-foreground"
              >
                {withSpaces}자 (공백 포함) · 글자 수 제한 없음
              </p>
            )}
            <p className="text-muted-foreground">{secondaryCountText}</p>
          </div>
        </div>

        <DraftSentenceList sentences={draft.sentences} />

        {draft.blanks.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
            <p className="break-words">
              <span className="font-semibold">채울 빈칸:</span> {draft.blanks.join(', ')}
            </p>
          </div>
        )}

        {draft.coachingComments.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <h4 className="text-xs font-semibold text-muted-foreground">코칭 코멘트</h4>
            <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
              {draft.coachingComments.map((comment, idx) => (
                <li key={idx} className="whitespace-pre-wrap break-words leading-relaxed">
                  {comment}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
