import type {
  ApplicationStatus,
  DraftSourceType,
  DraftVerifyNote,
  QuestionOrigin,
  RequirementCategory,
} from '@/api/types'

export const CATEGORY_LABEL: Record<RequirementCategory, string> = {
  REQUIRED: '필수',
  PREFERRED: '우대',
}

export const SOURCE_TYPE_LABEL: Record<DraftSourceType, string> = {
  CARD: '경험 카드',
  ANSWER: '내 답변',
  NONE: '출처 없음',
}

export const VERIFY_NOTE_LABEL: Record<DraftVerifyNote, string> = {
  NO_SOURCE: '출처 없음',
  NUMBER_NOT_IN_SOURCE: '출처에 없는 숫자',
}

export const ORIGIN_LABEL: Record<QuestionOrigin, string> = {
  POSTING: '',
  DEFAULT: '기본 문항',
}

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  ANALYZED: '분석 완료',
  DRAFTED: '초안 완료',
  SUBMITTED: '제출 완료',
}
