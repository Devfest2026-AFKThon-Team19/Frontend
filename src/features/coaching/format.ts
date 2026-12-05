import type { ApplicationResponse, QuestionResponse } from '@/api/types'

/** `회사 · 직무` — 회사명이 없으면 `회사명 미정`, 직무가 없으면 생략한다. */
export function headerTitle(app: Pick<ApplicationResponse, 'companyName' | 'positionTitle'>) {
  const company = app.companyName?.trim() || '회사명 미정'
  const position = app.positionTitle?.trim()
  return position ? `${company} · ${position}` : company
}

/** `2026-12-19` → `2026년 12월 19일`. 형식이 다르면 받은 그대로 둔다. */
export function formatDeadline(deadline: string | null | undefined): string | null {
  if (!deadline) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(deadline)
  if (!m) return deadline
  return `${Number(m[1])}년 ${Number(m[2])}월 ${Number(m[3])}일`
}

/** `500자 이내 (공백 포함)` / `500자 이내 (공백 제외)` / `글자 수 제한 없음` */
export function limitLabel(q: Pick<QuestionResponse, 'charLimit' | 'limitIncludesSpaces'>) {
  if (q.charLimit == null) return '글자 수 제한 없음'
  return `${q.charLimit}자 이내 (${q.limitIncludesSpaces ? '공백 포함' : '공백 제외'})`
}

/** 코칭 질문 textarea의 placeholder: `{fieldLabel}: {question}` */
export function coachingPlaceholder(q: { fieldLabel: string; question: string }) {
  return `${q.fieldLabel}: ${q.question}`
}
