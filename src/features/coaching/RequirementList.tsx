import type { ExperienceCardResponse, RequirementResponse } from '@/api/types'
import { CATEGORY_LABEL } from '@/lib/labels'
import { Section } from './Section'

export function RequirementList({
  requirements,
  cards,
}: {
  requirements: RequirementResponse[]
  cards: ExperienceCardResponse[]
}) {
  const titleOf = new Map(cards.map((c) => [c.id, c.title]))
  return (
    <Section id="requirements-title" title="요구 역량과 내 경험">
      <ul className="flex flex-col gap-3">
        {requirements.map((r) => {
          const titles = r.matchedCardIds.flatMap((id) => titleOf.get(id) ?? [])
          return (
            <li key={r.id} className="rounded-lg border p-3">
              <p className="break-keep">
                <span
                  className={
                    r.category === 'REQUIRED'
                      ? 'mr-2 rounded-md bg-primary px-1.5 py-0.5 text-xs text-primary-foreground'
                      : 'mr-2 rounded-md bg-secondary px-1.5 py-0.5 text-xs text-secondary-foreground'
                  }
                >
                  {CATEGORY_LABEL[r.category]}
                </span>
                {r.text}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {titles.length > 0 ? `→ ${titles.join(', ')}` : '연결된 경험 없음'}
              </p>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
