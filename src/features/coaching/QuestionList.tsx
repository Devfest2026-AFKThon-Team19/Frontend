import type { QuestionResponse } from '@/api/types'
import { ORIGIN_LABEL } from '@/lib/labels'
import { limitLabel } from './format'
import { Section } from './Section'

export function QuestionList({ questions }: { questions: QuestionResponse[] }) {
  return (
    <Section id="questions-title" title="자소서 문항">
      <ol className="flex flex-col gap-3">
        {questions.map((q) => (
          <li key={q.id} className="rounded-lg border p-3">
            <p className="break-keep whitespace-pre-wrap">
              <span className="mr-1 font-semibold">{q.order}.</span>
              {q.text}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>{limitLabel(q)}</span>
              {q.origin === 'DEFAULT' && (
                <span className="rounded-md bg-secondary px-1.5 py-0.5 text-xs text-secondary-foreground">
                  {ORIGIN_LABEL.DEFAULT}
                </span>
              )}
            </p>
          </li>
        ))}
      </ol>
    </Section>
  )
}
