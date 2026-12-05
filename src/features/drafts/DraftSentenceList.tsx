import type { DraftSentenceResponse } from '@/api/types'
import { SOURCE_TYPE_LABEL, VERIFY_NOTE_LABEL } from '@/lib/labels'

type DraftSentenceListProps = {
  sentences: DraftSentenceResponse[]
}

function sourceChipClass(sourceType: DraftSentenceResponse['sourceType']): string {
  switch (sourceType) {
    case 'CARD':
      return 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
    case 'ANSWER':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
    case 'NONE':
      return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
  }
}

function sourceChipText(sentence: DraftSentenceResponse): string {
  if (sentence.sourceType === 'CARD') {
    return sentence.sourceLabel
      ? `${SOURCE_TYPE_LABEL.CARD}: ${sentence.sourceLabel}`
      : SOURCE_TYPE_LABEL.CARD
  }
  return SOURCE_TYPE_LABEL[sentence.sourceType]
}

export function DraftSentenceList({ sentences }: DraftSentenceListProps) {
  if (sentences.length === 0) return null

  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-xs font-semibold text-muted-foreground">문장별 출처</h4>
      <ul className="flex flex-col gap-2">
        {sentences.map((sentence, idx) => {
          const showNumberWarning = sentence.verifyNote === 'NUMBER_NOT_IN_SOURCE'
          const showExtraNoSource =
            sentence.verifyNote === 'NO_SOURCE' && sentence.sourceType !== 'NONE'

          return (
            <li
              key={`${idx}-${sentence.sourceId ?? sentence.sourceType}`}
              className={`rounded-lg border p-3 text-sm ${
                sentence.hasBlank
                  ? 'border-amber-300 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20'
                  : 'border-border bg-muted/30'
              }`}
            >
              <p className="whitespace-pre-wrap break-words leading-relaxed text-foreground">
                {sentence.text}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex max-w-full items-center rounded-full border px-2 py-0.5 text-xs font-medium break-all ${sourceChipClass(sentence.sourceType)}`}
                >
                  {sourceChipText(sentence)}
                </span>
                {sentence.sourceType === 'ANSWER' && sentence.sourceLabel && (
                  <span className="text-xs text-muted-foreground break-words">
                    {sentence.sourceLabel}
                  </span>
                )}
                {showNumberWarning && (
                  <span className="inline-flex items-center rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                    ⚠ {VERIFY_NOTE_LABEL.NUMBER_NOT_IN_SOURCE}
                  </span>
                )}
                {showExtraNoSource && (
                  <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                    {VERIFY_NOTE_LABEL.NO_SOURCE}
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
