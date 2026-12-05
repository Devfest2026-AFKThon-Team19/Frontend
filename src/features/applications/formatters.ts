export function formatDeadline(deadline?: string | null): string | null {
  if (!deadline) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(deadline.trim())
  if (!match) return deadline
  return `${match[1]}년 ${Number(match[2])}월 ${Number(match[3])}일`
}

export function formatCompanyPosition(
  companyName?: string | null,
  positionTitle?: string | null,
): string {
  const company = companyName?.trim() ? companyName.trim() : '회사명 미정'
  const position = positionTitle?.trim()
  return position ? `${company} · ${position}` : company
}
