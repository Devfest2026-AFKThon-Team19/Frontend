import { HttpResponse, delay, http } from 'msw'
import type {
  ApplicationCreateRequest,
  ApplicationResponse,
  ApplicationStatus,
  ApplicationSummaryResponse,
  CoachingQuestionResponse,
  DraftCreateRequest,
  DraftResponse,
  DraftSentenceResponse,
  LoginRequest,
  ProblemDetail,
  SignupRequest,
  StatusUpdateRequest,
} from '@/api/types'
import { STATUS_LABEL } from '@/lib/labels'

type User = { id: number; email: string; password: string }

let users: User[] = []
let nextUserId = 1
let nextAppId = 1
let applicationsByEmail = new Map<string, ApplicationResponse[]>()

const MOCK_AI_DELAY_MS = import.meta.env.MODE === 'test' ? 20 : 1500

/** Reset in-memory state (used by tests). */
export function resetMockDb(seed: Array<{ email: string; password: string }> = []) {
  users = seed.map((u, i) => ({ id: i + 1, ...u }))
  nextUserId = users.length + 1
  nextAppId = 1
  applicationsByEmail = new Map()
}

export function problem(
  status: number,
  title: string,
  instance: string,
  extra: Partial<ProblemDetail> = {},
) {
  const body: ProblemDetail = { type: 'about:blank', title, status, instance, ...extra }
  return HttpResponse.json(body, {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  })
}

// Fake JWT: header.payload.signature with a base64url JSON payload. Not verified anywhere.
function fakeJwt(user: User, expiresIn = 86400) {
  const b64 = (o: object) =>
    btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  const iat = Math.floor(Date.now() / 1000)
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: String(user.id), email: user.email, iat, exp: iat + expiresIn })}.mock`
}

function userFromAuth(request: Request): User | undefined {
  const header = request.headers.get('Authorization')
  if (!header?.startsWith('Bearer ')) return undefined
  const [, payload] = header.slice(7).split('.')
  if (!payload) return undefined
  try {
    const { sub } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as {
      sub: string
    }
    return users.find((u) => String(u.id) === sub)
  } catch {
    return undefined
  }
}

function nowIsoSeconds(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
}

function kstTodayDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function computeDaysLeft(deadline: string | null | undefined): number | null {
  if (!deadline) return null
  const [ty, tm, td] = kstTodayDate().split('-').map(Number)
  const [dy, dm, dd] = deadline.split('-').map(Number)
  if (!dy || !dm || !dd) return null
  const todayUtc = Date.UTC(ty, tm - 1, td)
  const deadlineUtc = Date.UTC(dy, dm - 1, dd)
  return Math.round((deadlineUtc - todayUtc) / 86_400_000)
}

function computeDdayLabel(daysLeft: number | null): string {
  if (daysLeft === null) return '마감일 미정'
  if (daysLeft === 0) return 'D-DAY'
  if (daysLeft > 0) return `D-${daysLeft}`
  return `D+${Math.abs(daysLeft)}`
}

function normalizeForCount(text: string): string {
  return text.normalize('NFC').replace(/\r\n/g, '\n')
}

function countWithSpaces(text: string): number {
  return Array.from(normalizeForCount(text)).length
}

function countWithoutSpaces(text: string): number {
  let count = 0
  for (const ch of normalizeForCount(text)) {
    if (!/[\s\u00A0]/u.test(ch)) count += 1
  }
  return count
}

function parseDeadlineFromPosting(postingText: string): {
  deadline: string | null
  deadlineSourceText: string | null
} {
  const koMatch = postingText.match(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일[^\n]*/)
  if (koMatch) {
    const [, y, m, d] = koMatch
    return {
      deadline: `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`,
      deadlineSourceText: koMatch[0].trim(),
    }
  }
  const isoMatch = postingText.match(/\d{4}-\d{2}-\d{2}/)
  if (isoMatch) {
    return { deadline: isoMatch[0], deadlineSourceText: isoMatch[0] }
  }
  return { deadline: null, deadlineSourceText: null }
}

function extractCompanyAndPosition(postingText: string): {
  companyName: string | null
  positionTitle: string | null
} {
  if (postingText.includes('하늘핀테크')) {
    return { companyName: '하늘핀테크', positionTitle: '백엔드 개발(신입)' }
  }
  const firstLine = postingText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean)
  return {
    companyName: firstLine ? firstLine.slice(0, 40) : null,
    positionTitle: '지원 직무',
  }
}

function toSummary(app: ApplicationResponse): ApplicationSummaryResponse {
  return {
    id: app.id,
    companyName: app.companyName ?? null,
    positionTitle: app.positionTitle ?? null,
    deadline: app.deadline ?? null,
    daysLeft: app.daysLeft ?? null,
    ddayLabel: app.ddayLabel,
    status: app.status,
    statusLabel: app.statusLabel,
    questionCount: app.questions.length,
    createdAt: app.createdAt,
    updatedAt: app.updatedAt,
  }
}

function buildDraftForQuestion(
  question: ApplicationResponse['questions'][number],
  app: ApplicationResponse,
  answeredQuestions: CoachingQuestionResponse[],
): DraftResponse {
  const firstCard = app.cards[0]
  const sentences: DraftSentenceResponse[] = []

  if (firstCard) {
    sentences.push({
      text: `${firstCard.situation ?? '프로젝트'}에서 ${firstCard.role ?? '담당 역할'}을 맡아 ${firstCard.action ?? '핵심 기능을 구현'}했습니다.`,
      sourceType: 'CARD',
      sourceId: firstCard.id,
      sourceLabel: firstCard.title,
      verified: true,
      verifyNote: null,
      hasBlank: false,
    })
  }

  for (const cq of answeredQuestions) {
    const answerText = cq.answer?.trim()
    if (!answerText) continue
    sentences.push({
      text: `${answerText}을(를) 달성했습니다.`,
      sourceType: 'ANSWER',
      sourceId: cq.id,
      sourceLabel: `답변: ${cq.question.slice(0, 20).trimEnd()}`,
      verified: true,
      verifyNote: null,
      hasBlank: false,
    })
  }

  const blankLabel =
    question.order === 1
      ? `${app.companyName ?? '지원 회사'}을(를) 고른 이유`
      : '협업 과정에서 배운 점'
  sentences.push({
    text: `[빈칸: ${blankLabel}]`,
    sourceType: 'NONE',
    sourceId: null,
    sourceLabel: null,
    verified: false,
    verifyNote: 'NO_SOURCE',
    hasBlank: true,
  })

  const text = sentences.map((s) => s.text).join(' ')
  const charCountWithSpaces = countWithSpaces(text)
  const charCountWithoutSpaces = countWithoutSpaces(text)
  const effectiveCount = question.limitIncludesSpaces
    ? charCountWithSpaces
    : charCountWithoutSpaces
  const overLimit = question.charLimit != null && effectiveCount > question.charLimit

  return {
    questionId: question.id,
    text,
    sentences,
    charCountWithSpaces,
    charCountWithoutSpaces,
    charLimit: question.charLimit ?? null,
    overLimit,
    shortened: false,
    blanks: [blankLabel],
    coachingComments: [
      '지원 동기와 경험을 회사의 직무 요구역량과 연결해 보세요.',
      '빈칸 1곳을 본인 경험으로 채워 주세요.',
      '출처가 확인되지 않은 문장 1개를 직접 확인해 주세요.',
    ],
  }
}

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const handlers = [
  http.post('/api/auth/signup', async ({ request }) => {
    const body = (await request.json()) as SignupRequest
    const errors: ProblemDetail['errors'] = []
    if (!emailRe.test(body.email ?? ''))
      errors.push({ field: 'email', message: 'must be a well-formed email address' })
    if (!body.password || body.password.length < 8 || body.password.length > 72)
      errors.push({ field: 'password', message: 'size must be between 8 and 72' })
    if (errors.length)
      return problem(400, 'Bad Request', '/api/auth/signup', {
        detail: 'Validation failed',
        errors,
      })
    if (users.some((u) => u.email === body.email))
      return problem(409, 'Email already registered', '/api/auth/signup', {
        detail: `${body.email} is already registered`,
      })
    const user: User = { id: nextUserId++, email: body.email, password: body.password }
    users.push(user)
    return HttpResponse.json({ id: user.id, email: user.email }, { status: 201 })
  }),

  http.post('/api/auth/login', async ({ request }) => {
    const body = (await request.json()) as LoginRequest
    const user = users.find((u) => u.email === body.email && u.password === body.password)
    if (!user) return problem(401, 'Unauthorized', '/api/auth/login', { detail: 'Bad credentials' })
    return HttpResponse.json({ accessToken: fakeJwt(user), tokenType: 'Bearer', expiresIn: 86400 })
  }),

  http.post('/api/auth/guest', () => {
    const id = nextUserId++
    const user: User = {
      id,
      email: `guest-${id}-${crypto.randomUUID()}@guest.local`,
      password: crypto.randomUUID(),
    }
    users.push(user)
    return HttpResponse.json(
      {
        accessToken: fakeJwt(user, 604800),
        tokenType: 'Bearer',
        expiresIn: 604800,
      },
      { status: 201 },
    )
  }),

  http.get('/api/me', ({ request }) => {
    const user = userFromAuth(request)
    if (!user)
      return problem(401, 'Unauthorized', '/api/me', { detail: 'Missing or invalid token' })
    return HttpResponse.json({ id: user.id, email: user.email })
  }),

  http.post('/api/applications', async ({ request }) => {
    const user = userFromAuth(request)
    if (!user) {
      return problem(401, 'Unauthorized', '/api/applications', {
        detail: 'Missing or invalid Bearer token',
      })
    }

    const body = (await request.json()) as Partial<ApplicationCreateRequest>
    const postingText = body.postingText ?? ''
    const memoText = body.memoText ?? ''
    const errors: NonNullable<ProblemDetail['errors']> = []
    if (!postingText.trim()) {
      errors.push({ field: 'postingText', message: 'must not be blank' })
    } else if (postingText.length > 12000) {
      errors.push({ field: 'postingText', message: 'size must be between 0 and 12000' })
    }
    if (!memoText.trim()) {
      errors.push({ field: 'memoText', message: 'must not be blank' })
    } else if (memoText.length > 12000) {
      errors.push({ field: 'memoText', message: 'size must be between 0 and 12000' })
    }
    if (errors.length) {
      return problem(400, 'Bad Request', '/api/applications', {
        detail: 'Validation failed',
        errors,
      })
    }

    if (postingText.includes('__AI_FAIL__') || memoText.includes('__AI_FAIL__')) {
      return problem(502, 'AI service unavailable', '/api/applications', {
        detail: 'AI 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요.',
        reason: 'TIMEOUT',
      })
    }

    await delay(MOCK_AI_DELAY_MS)

    const parsedDeadline = parseDeadlineFromPosting(postingText)
    const deadline = body.deadline?.trim() ? body.deadline.trim() : parsedDeadline.deadline
    if (deadline && !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
      return problem(400, 'Bad Request', '/api/applications', {
        detail: 'Invalid deadline format',
      })
    }

    const daysLeft = computeDaysLeft(deadline)
    const ddayLabel = computeDdayLabel(daysLeft)
    const { companyName, positionTitle } = extractCompanyAndPosition(postingText)
    const timestamp = nowIsoSeconds()

    const app: ApplicationResponse = {
      id: nextAppId++,
      companyName,
      positionTitle,
      deadline,
      deadlineSourceText: body.deadline?.trim() ? null : parsedDeadline.deadlineSourceText,
      daysLeft,
      ddayLabel,
      status: 'ANALYZED',
      statusLabel: STATUS_LABEL.ANALYZED,
      postingText,
      memoText,
      questions: [
        {
          id: 'q1',
          order: 1,
          text: '하늘핀테크에 지원한 동기와 입사 후 이루고 싶은 목표를 작성해 주세요.',
          charLimit: 500,
          limitIncludesSpaces: true,
          origin: 'POSTING',
        },
        {
          id: 'q2',
          order: 2,
          text: '팀 프로젝트에서 의견 충돌을 해결한 경험을 작성해 주세요.',
          charLimit: 700,
          limitIncludesSpaces: true,
          origin: 'POSTING',
        },
      ],
      requirements: [
        {
          id: 'r1',
          text: 'Java 또는 Kotlin과 Spring Boot로 REST API를 개발해 본 경험',
          category: 'REQUIRED',
          matchedCardIds: ['c1'],
        },
        {
          id: 'r2',
          text: '동료와 적극적으로 소통하고 협업하는 태도',
          category: 'REQUIRED',
          matchedCardIds: ['c2'],
        },
        {
          id: 'r3',
          text: 'AWS 등 클라우드에 서비스를 배포해 본 경험',
          category: 'PREFERRED',
          matchedCardIds: [],
        },
      ],
      cards: [
        {
          id: 'c1',
          title: '캠퍼스마켓 백엔드 개발',
          situation: '캡스톤디자인에서 팀원 4명과 캠퍼스 중고거래 앱을 만들었다',
          role: '백엔드 담당',
          action: 'Spring Boot, JPA, MySQL로 상품 등록·채팅 API를 만들었다',
          result: null,
          requirementIds: ['r1'],
        },
        {
          id: 'c2',
          title: 'API 명세 협업 개선',
          situation: '프론트 팀원과 API 응답 형식 때문에 자주 충돌이 발생했다',
          role: '백엔드 담당',
          action: '노션에 API 명세를 정리하고 매주 화요일 30분 정기 회의를 제안해 진행했다',
          result: null,
          requirementIds: ['r2'],
        },
      ],
      coachingQuestions: [
        {
          id: 'cq1',
          cardId: 'c1',
          field: 'RESULT',
          fieldLabel: '결과',
          question: '캠퍼스마켓을 출시한 뒤 어떤 변화나 성과가 있었나요?',
          answer: null,
        },
        {
          id: 'cq2',
          cardId: 'c2',
          field: 'RESULT',
          fieldLabel: '결과',
          question: 'API 명세 정리와 정기 회의 이후 협업은 어떻게 달라졌나요?',
          answer: null,
        },
      ],
      drafts: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    const list = applicationsByEmail.get(user.email) ?? []
    list.push(app)
    applicationsByEmail.set(user.email, list)

    return HttpResponse.json(app, { status: 201 })
  }),

  http.get('/api/applications', ({ request }) => {
    const user = userFromAuth(request)
    if (!user) {
      return problem(401, 'Unauthorized', '/api/applications', {
        detail: 'Missing or invalid Bearer token',
      })
    }

    const list = [...(applicationsByEmail.get(user.email) ?? [])].sort((a, b) => {
      if (a.deadline && b.deadline) {
        const cmp = a.deadline.localeCompare(b.deadline)
        if (cmp !== 0) return cmp
      } else if (a.deadline && !b.deadline) {
        return -1
      } else if (!a.deadline && b.deadline) {
        return 1
      }
      return b.id - a.id
    })

    return HttpResponse.json(list.map(toSummary))
  }),

  http.get('/api/applications/:id', ({ request, params }) => {
    const user = userFromAuth(request)
    if (!user) {
      return problem(401, 'Unauthorized', `/api/applications/${String(params.id)}`, {
        detail: 'Missing or invalid Bearer token',
      })
    }

    const id = Number(params.id)
    if (!Number.isInteger(id) || id <= 0) {
      return problem(400, 'Bad Request', `/api/applications/${String(params.id)}`, {
        detail: 'Invalid application id',
      })
    }

    const app = (applicationsByEmail.get(user.email) ?? []).find((item) => item.id === id)
    if (!app) {
      return problem(404, 'Application not found', `/api/applications/${id}`, {
        detail: `Application ${id} not found`,
      })
    }

    return HttpResponse.json(app)
  }),

  http.post('/api/applications/:id/drafts', async ({ request, params }) => {
    const user = userFromAuth(request)
    if (!user) {
      return problem(401, 'Unauthorized', `/api/applications/${String(params.id)}/drafts`, {
        detail: 'Missing or invalid Bearer token',
      })
    }

    const id = Number(params.id)
    if (!Number.isInteger(id) || id <= 0) {
      return problem(400, 'Bad Request', `/api/applications/${String(params.id)}/drafts`, {
        detail: 'Invalid application id',
      })
    }

    const app = (applicationsByEmail.get(user.email) ?? []).find((item) => item.id === id)
    if (!app) {
      return problem(404, 'Application not found', `/api/applications/${id}/drafts`, {
        detail: `Application ${id} not found`,
      })
    }

    const body = (await request.json()) as Partial<DraftCreateRequest>
    const answers = body.answers ?? []
    const validIds = new Set(app.coachingQuestions.map((cq) => cq.id))
    const seenIds = new Set<string>()

    for (let i = 0; i < answers.length; i++) {
      const entry = answers[i]
      if (!entry?.coachingQuestionId || !validIds.has(entry.coachingQuestionId)) {
        return problem(400, 'Bad Request', `/api/applications/${id}/drafts`, {
          detail: 'Unknown coachingQuestionId',
          errors: [
            {
              field: `answers[${i}].coachingQuestionId`,
              message: 'unknown coachingQuestionId',
            },
          ],
        })
      }
      if (seenIds.has(entry.coachingQuestionId)) {
        return problem(400, 'Bad Request', `/api/applications/${id}/drafts`, {
          detail: 'Duplicate coachingQuestionId',
          errors: [
            {
              field: `answers[${i}].coachingQuestionId`,
              message: 'duplicate coachingQuestionId',
            },
          ],
        })
      }
      seenIds.add(entry.coachingQuestionId)
      if (!entry.answer || !entry.answer.trim()) {
        return problem(400, 'Bad Request', `/api/applications/${id}/drafts`, {
          detail: 'Validation failed',
          errors: [{ field: `answers[${i}].answer`, message: 'must not be blank' }],
        })
      }
    }

    for (const entry of answers) {
      const target = app.coachingQuestions.find((cq) => cq.id === entry.coachingQuestionId)
      if (target) target.answer = entry.answer
    }

    if (answers.some((a) => a.answer.includes('__AI_FAIL__'))) {
      return problem(502, 'AI service unavailable', `/api/applications/${id}/drafts`, {
        detail: 'AI 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요.',
        reason: 'TIMEOUT',
      })
    }

    await delay(MOCK_AI_DELAY_MS)

    const answered = app.coachingQuestions.filter((cq) => Boolean(cq.answer?.trim()))
    app.drafts = app.questions.map((q) => buildDraftForQuestion(q, app, answered))
    if (app.status !== 'SUBMITTED') {
      app.status = 'DRAFTED'
      app.statusLabel = STATUS_LABEL.DRAFTED
    }
    app.updatedAt = nowIsoSeconds()

    return HttpResponse.json(app)
  }),

  http.patch('/api/applications/:id/status', async ({ request, params }) => {
    const user = userFromAuth(request)
    if (!user) {
      return problem(401, 'Unauthorized', `/api/applications/${String(params.id)}/status`, {
        detail: 'Missing or invalid Bearer token',
      })
    }

    const id = Number(params.id)
    if (!Number.isInteger(id) || id <= 0) {
      return problem(400, 'Bad Request', `/api/applications/${String(params.id)}/status`, {
        detail: 'Invalid application id',
      })
    }

    const app = (applicationsByEmail.get(user.email) ?? []).find((item) => item.id === id)
    if (!app) {
      return problem(404, 'Application not found', `/api/applications/${id}/status`, {
        detail: `Application ${id} not found`,
      })
    }

    const body = (await request.json()) as Partial<StatusUpdateRequest>
    const nextStatus = body.status as ApplicationStatus | undefined
    if (!nextStatus || !(nextStatus in STATUS_LABEL)) {
      return problem(400, 'Bad Request', `/api/applications/${id}/status`, {
        detail: 'Invalid status',
      })
    }
    if (nextStatus === 'DRAFTED' && app.drafts.length === 0) {
      return problem(400, 'Bad Request', `/api/applications/${id}/status`, {
        detail: 'Cannot set DRAFTED without drafts',
        errors: [{ field: 'status', message: 'cannot transition to DRAFTED without drafts' }],
      })
    }
    if (nextStatus === 'ANALYZED' && app.drafts.length > 0) {
      return problem(400, 'Bad Request', `/api/applications/${id}/status`, {
        detail: 'Cannot set ANALYZED when drafts exist',
        errors: [{ field: 'status', message: 'cannot transition to ANALYZED when drafts exist' }],
      })
    }

    app.status = nextStatus
    app.statusLabel = STATUS_LABEL[nextStatus]
    app.updatedAt = nowIsoSeconds()

    return HttpResponse.json(app)
  }),
]
