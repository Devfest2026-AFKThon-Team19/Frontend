import { describe, expect, it } from 'vitest'
import { formatCompanyPosition, formatDeadline } from './formatters'

describe('application formatters', () => {
  it('formats YYYY-MM-DD deadlines to Korean date format', () => {
    expect(formatDeadline('2026-12-19')).toBe('2026년 12월 19일')
    expect(formatDeadline('2026-01-05')).toBe('2026년 1월 5일')
  })

  it('returns null for null, undefined, or empty deadline', () => {
    expect(formatDeadline(null)).toBeNull()
    expect(formatDeadline(undefined)).toBeNull()
    expect(formatDeadline('')).toBeNull()
  })

  it('formats company and position with fallback for missing companyName', () => {
    expect(formatCompanyPosition('하늘핀테크', '백엔드 개발(신입)')).toBe(
      '하늘핀테크 · 백엔드 개발(신입)',
    )
    expect(formatCompanyPosition(null, '백엔드 개발(신입)')).toBe('회사명 미정 · 백엔드 개발(신입)')
    expect(formatCompanyPosition(undefined, null)).toBe('회사명 미정')
    expect(formatCompanyPosition('하늘핀테크', null)).toBe('하늘핀테크')
  })
})
