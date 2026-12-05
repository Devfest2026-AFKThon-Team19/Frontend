import type { components } from './schema'

// Existing auth DTOs from boilerplate OpenAPI schema
export type UserResponse = components['schemas']['UserResponse']
export type TokenResponse = components['schemas']['TokenResponse']
export type SignupRequest = components['schemas']['SignupRequest']
export type LoginRequest = components['schemas']['LoginRequest']
export type FieldError = components['schemas']['FieldError']

export type AiFailureReason = 'TIMEOUT' | 'UPSTREAM_ERROR' | 'INVALID_OUTPUT'

export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  errors?: FieldError[]
  reason?: AiFailureReason | string
}

export type ApplicationStatus = 'ANALYZED' | 'DRAFTED' | 'SUBMITTED'
export type QuestionOrigin = 'POSTING' | 'DEFAULT'
export type RequirementCategory = 'REQUIRED' | 'PREFERRED'
export type CoachingField = 'SITUATION' | 'ROLE' | 'ACTION' | 'RESULT'
export type DraftSourceType = 'CARD' | 'ANSWER' | 'NONE'
export type DraftVerifyNote = 'NO_SOURCE' | 'NUMBER_NOT_IN_SOURCE'

export interface ApplicationCreateRequest {
  postingText: string
  memoText: string
  deadline?: string | null
}

export interface AnswerRequest {
  coachingQuestionId: string
  answer: string
}

export interface DraftCreateRequest {
  answers: AnswerRequest[]
}

export interface StatusUpdateRequest {
  status: ApplicationStatus
}

export interface QuestionResponse {
  id: string
  order: number
  text: string
  charLimit?: number | null
  limitIncludesSpaces: boolean
  origin: QuestionOrigin
}

export interface RequirementResponse {
  id: string
  text: string
  category: RequirementCategory
  matchedCardIds: string[]
}

export interface ExperienceCardResponse {
  id: string
  title: string
  situation?: string | null
  role?: string | null
  action?: string | null
  result?: string | null
  requirementIds: string[]
}

export interface CoachingQuestionResponse {
  id: string
  cardId: string
  field: CoachingField
  fieldLabel: string
  question: string
  answer?: string | null
}

export interface DraftSentenceResponse {
  text: string
  sourceType: DraftSourceType
  sourceId?: string | null
  sourceLabel?: string | null
  verified: boolean
  verifyNote?: DraftVerifyNote | null
  hasBlank: boolean
}

export interface DraftResponse {
  questionId: string
  text: string
  sentences: DraftSentenceResponse[]
  charCountWithSpaces: number
  charCountWithoutSpaces: number
  charLimit?: number | null
  overLimit: boolean
  shortened: boolean
  blanks: string[]
  coachingComments: string[]
}

export interface ApplicationResponse {
  id: number
  companyName?: string | null
  positionTitle?: string | null
  deadline?: string | null
  deadlineSourceText?: string | null
  daysLeft?: number | null
  ddayLabel: string
  status: ApplicationStatus
  statusLabel: string
  postingText: string
  memoText: string
  questions: QuestionResponse[]
  requirements: RequirementResponse[]
  cards: ExperienceCardResponse[]
  coachingQuestions: CoachingQuestionResponse[]
  drafts: DraftResponse[]
  createdAt: string
  updatedAt: string
}

export interface ApplicationSummaryResponse {
  id: number
  companyName?: string | null
  positionTitle?: string | null
  deadline?: string | null
  daysLeft?: number | null
  ddayLabel: string
  status: ApplicationStatus
  statusLabel: string
  questionCount: number
  createdAt: string
  updatedAt: string
}
