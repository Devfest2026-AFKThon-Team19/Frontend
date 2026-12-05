import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import type { ApplicationResponse, DraftCreateRequest } from '@/api/types'
import { server } from '@/mocks/server'
import { renderApp } from '@/test/render'
import { coachingPlaceholder, formatDeadline, headerTitle, limitLabel } from './format'
import { toAnswers } from './answers'

const app: ApplicationResponse = {
  id: 7,
  companyName: null,
  positionTitle: '백엔드 개발(신입)',
  deadline: '2026-12-19',
  deadlineSourceText: null,
  daysLeft: 14,
  ddayLabel: 'D-14',
  status: 'ANALYZED',
  statusLabel: '분석 완료',
  postingText: '[예시 공고]',
  memoText: '[예시 메모]',
  questions: [
    {
      id: 'q1',
      order: 1,
      text: '지원 동기를 작성해 주세요.',
      charLimit: 500,
      limitIncludesSpaces: true,
      origin: 'POSTING',
    },
    {
      id: 'q2',
      order: 2,
      text: '지원 동기와 직무 관련 강점을 작성해 주세요.',
      charLimit: null,
      limitIncludesSpaces: true,
      origin: 'DEFAULT',
    },
  ],
  requirements: [
    { id: 'r1', text: 'Spring Boot REST API 경험', category: 'REQUIRED', matchedCardIds: ['c1'] },
    { id: 'r2', text: '클라우드 배포 경험', category: 'PREFERRED', matchedCardIds: [] },
  ],
  cards: [
    {
      id: 'c1',
      title: '캠퍼스마켓 백엔드 개발',
      situation: '캡스톤디자인',
      role: '백엔드 담당',
      action: 'API 개발',
      result: null,
      requirementIds: ['r1'],
    },
  ],
  coachingQuestions: [
    {
      id: 'cq1',
      cardId: 'c1',
      field: 'RESULT',
      fieldLabel: '결과',
      question: '출시 뒤 어떤 성과가 있었나요?',
      answer: null,
    },
    {
      id: 'cq2',
      cardId: 'c1',
      field: 'ROLE',
      fieldLabel: '역할',
      question: '맡은 역할을 알려 주세요.',
      answer: '저장된 답',
    },
  ],
  drafts: [],
  createdAt: '2026-12-05T05:00:00Z',
  updatedAt: '2026-12-05T05:00:00Z',
}

describe('format', () => {
  it('formats header, deadline and limits', () => {
    expect(headerTitle({ companyName: null, positionTitle: null })).toBe('회사명 미정')
    expect(headerTitle({ companyName: '하늘핀테크', positionTitle: '백엔드' })).toBe(
      '하늘핀테크 · 백엔드',
    )
    expect(formatDeadline('2026-02-05')).toBe('2026년 2월 5일')
    expect(formatDeadline(null)).toBeNull()
    expect(limitLabel({ charLimit: 500, limitIncludesSpaces: true })).toBe('500자 이내 (공백 포함)')
    expect(limitLabel({ charLimit: 700, limitIncludesSpaces: false })).toBe(
      '700자 이내 (공백 제외)',
    )
    expect(limitLabel({ charLimit: null, limitIncludesSpaces: true })).toBe('글자 수 제한 없음')
    expect(coachingPlaceholder({ fieldLabel: '결과', question: 'Q?' })).toBe('결과: Q?')
  })

  it('sends only non-blank answers in order', () => {
    expect(toAnswers(['cq1', 'cq2', 'cq3'], { cq1: ' ', cq2: '답', cq3: '' })).toEqual([
      { coachingQuestionId: 'cq2', answer: '답' },
    ])
  })
})

describe('CoachingPage', () => {
  it('renders the analysis and posts answers for 초안 보기', async () => {
    localStorage.setItem('accessToken', 'test.e30.token')
    let sent: DraftCreateRequest | undefined
    server.use(
      http.get('/api/applications/7', () => HttpResponse.json(app)),
      http.post('/api/applications/7/drafts', async ({ request }) => {
        sent = (await request.json()) as DraftCreateRequest
        return HttpResponse.json({
          ...app,
          status: 'DRAFTED',
          statusLabel: '초안 완료',
          drafts: [
            {
              questionId: 'q1',
              text: '가입자 120명을 모았습니다.',
              sentences: [
                {
                  text: '가입자 120명을 모았습니다.',
                  sourceType: 'ANSWER',
                  sourceId: 'cq1',
                  sourceLabel: '답변: 출시 뒤',
                  verified: true,
                  verifyNote: null,
                  hasBlank: false,
                },
              ],
              charCountWithSpaces: 15,
              charCountWithoutSpaces: 13,
              charLimit: 500,
              overLimit: false,
              shortened: false,
              blanks: [],
              coachingComments: [],
            },
          ],
        } satisfies ApplicationResponse)
      }),
    )
    renderApp('/applications/7')

    expect(
      await screen.findByRole('heading', { name: '회사명 미정 · 백엔드 개발(신입)' }),
    ).toBeInTheDocument()
    expect(screen.getByText('D-14')).toBeInTheDocument()
    expect(screen.getByText('마감 2026년 12월 19일')).toBeInTheDocument()
    expect(screen.getByText('500자 이내 (공백 포함)')).toBeInTheDocument()
    expect(screen.getByText('글자 수 제한 없음')).toBeInTheDocument()
    expect(screen.getByText('기본 문항')).toBeInTheDocument()
    expect(screen.getByText('연결된 경험 없음')).toBeInTheDocument()
    expect(screen.getByText('→ 캠퍼스마켓 백엔드 개발')).toBeInTheDocument()
    expect(screen.getByText('비어 있음 · 아래 질문에 답해 주세요')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('역할: 맡은 역할을 알려 주세요.')).toHaveValue('저장된 답')

    const user = userEvent.setup()
    await user.type(
      screen.getByPlaceholderText('결과: 출시 뒤 어떤 성과가 있었나요?'),
      '출시 후 한 달 동안 가입자 120명',
    )
    await user.click(screen.getByRole('button', { name: '초안 보기' }))

    expect(await screen.findByText('초안 예시')).toBeInTheDocument()
    expect(sent).toEqual({
      answers: [
        { coachingQuestionId: 'cq1', answer: '출시 후 한 달 동안 가입자 120명' },
        { coachingQuestionId: 'cq2', answer: '저장된 답' },
      ],
    })
  })

  it('shows the 502 detail under the button and re-enables it', async () => {
    localStorage.setItem('accessToken', 'test.e30.token')
    server.use(
      http.get('/api/applications/7', () => HttpResponse.json(app)),
      http.post('/api/applications/7/drafts', () =>
        HttpResponse.json(
          {
            type: 'about:blank',
            title: 'AI service unavailable',
            status: 502,
            detail: 'AI 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요.',
          },
          { status: 502, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    )
    renderApp('/applications/7')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: '초안 보기' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('AI 응답을 받지 못했습니다')
    await waitFor(() => expect(screen.getByRole('button', { name: '초안 보기' })).toBeEnabled())
  })
})
