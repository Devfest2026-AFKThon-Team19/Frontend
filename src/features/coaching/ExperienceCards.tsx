import type { ExperienceCardResponse } from '@/api/types'
import { Section } from './Section'

const FIELDS = [
  ['situation', '상황'],
  ['role', '역할'],
  ['action', '행동'],
  ['result', '결과'],
] as const

export const EMPTY_FIELD_TEXT = '비어 있음 · 아래 질문에 답해 주세요'

export function ExperienceCards({ cards }: { cards: ExperienceCardResponse[] }) {
  return (
    <Section id="cards-title" title="경험 카드">
      <ul className="flex flex-col gap-3">
        {cards.map((c) => (
          <li key={c.id} className="rounded-lg border p-3">
            <h3 className="font-semibold break-keep">{c.title}</h3>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              {FIELDS.map(([key, label]) => {
                const value = c[key]?.trim()
                return (
                  <div key={key} className="contents">
                    <dt className="font-medium text-muted-foreground">{label}</dt>
                    <dd
                      className={
                        value
                          ? 'break-keep whitespace-pre-wrap'
                          : 'text-amber-700 dark:text-amber-400'
                      }
                    >
                      {value || EMPTY_FIELD_TEXT}
                    </dd>
                  </div>
                )
              })}
            </dl>
          </li>
        ))}
      </ul>
    </Section>
  )
}
