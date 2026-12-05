import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { DraftResponse, QuestionResponse } from '@/api/types'
import { countWithSpaces } from '@/lib/charCount'
import { DraftSection } from './DraftSection'

const sampleQuestions: QuestionResponse[] = [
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
    charLimit: 10,
    limitIncludesSpaces: false,
    origin: 'DEFAULT',
  },
]

const sampleDrafts: DraftResponse[] = [
  {
    questionId: 'q1',
    text: '캡스톤디자인에서 팀원 4명과 캠퍼스마켓의 백엔드를 맡았습니다. 출시 후 한 달 동안 가입자 120명을 모았습니다. [빈칸: 하늘핀테크를 고른 이유]',
    sentences: [
      {
        text: '캡스톤디자인에서 팀원 4명과 캠퍼스마켓의 백엔드를 맡았습니다.',
        sourceType: 'CARD',
        sourceId: 'c1',
        sourceLabel: '캠퍼스마켓 백엔드 개발',
        verified: true,
        hasBlank: false,
      },
      {
        text: '출시 후 한 달 동안 가입자 120명을 모았습니다.',
        sourceType: 'ANSWER',
        sourceId: 'cq1',
        sourceLabel: '답변: 캠퍼스마켓을 출시한 뒤 어떤 변화나',
        verified: true,
        hasBlank: false,
      },
      {
        text: '서비스 응답 속도를 50% 개선했습니다.',
        sourceType: 'CARD',
        sourceId: 'c1',
        sourceLabel: '캠퍼스마켓 백엔드 개발',
        verified: false,
        verifyNote: 'NUMBER_NOT_IN_SOURCE',
        hasBlank: false,
      },
      {
        text: '[빈칸: 하늘핀테크를 고른 이유]',
        sourceType: 'NONE',
        verified: false,
        verifyNote: 'NO_SOURCE',
        hasBlank: true,
      },
    ],
    charCountWithSpaces: 81,
    charCountWithoutSpaces: 64,
    charLimit: 500,
    overLimit: false,
    shortened: false,
    blanks: ['하늘핀테크를 고른 이유'],
    coachingComments: [
      '지원 동기를 회사의 서비스와 연결해 보세요.',
      '빈칸 1곳을 본인 경험으로 채워 주세요.',
    ],
  },
]

describe('DraftSection', () => {
  it('returns null when drafts is empty', () => {
    const { container } = render(<DraftSection questions={sampleQuestions} drafts={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders heading, note, draft textarea, chips, warnings, blanks, and comments', () => {
    render(<DraftSection questions={sampleQuestions} drafts={sampleDrafts} />)

    expect(screen.getByRole('heading', { name: '초안 예시' })).toBeInTheDocument()
    expect(screen.getByText('초안은 예시예요. 내 경험과 말로 고쳐 쓰세요.')).toBeInTheDocument()
    expect(screen.getByText(sampleQuestions[0].text)).toBeInTheDocument()

    const textarea = screen.getByPlaceholderText('초안 예시')
    expect(textarea).toHaveValue(sampleDrafts[0].text)

    const initialCount = countWithSpaces(sampleDrafts[0].text)
    expect(screen.getByTestId('draft-counter-q1')).toHaveTextContent(
      `${initialCount}/500자 (공백 포함)`,
    )

    expect(screen.getAllByText('경험 카드: 캠퍼스마켓 백엔드 개발')).toHaveLength(2)
    expect(screen.getByText('내 답변')).toBeInTheDocument()
    expect(screen.getByText('출처 없음')).toBeInTheDocument()
    expect(screen.getByText('⚠ 출처에 없는 숫자')).toBeInTheDocument()
    expect(screen.getByText(/채울 빈칸:/).parentElement).toHaveTextContent(
      '채울 빈칸: 하늘핀테크를 고른 이유',
    )
    expect(screen.getByText('지원 동기를 회사의 서비스와 연결해 보세요.')).toBeInTheDocument()
    expect(screen.getByText('빈칸 1곳을 본인 경험으로 채워 주세요.')).toBeInTheDocument()
  })

  it('recomputes counter on edit and highlights in red when over limit (including spaces-excluded)', async () => {
    const user = userEvent.setup()
    const draftWithoutSpacesLimit: DraftResponse = {
      questionId: 'q2',
      text: '하나 둘 셋',
      sentences: [],
      charCountWithSpaces: 6,
      charCountWithoutSpaces: 4,
      charLimit: 10,
      overLimit: false,
      shortened: true,
      blanks: [],
      coachingComments: [],
    }

    render(<DraftSection questions={sampleQuestions} drafts={[draftWithoutSpacesLimit]} />)

    expect(screen.getByText('기본 문항')).toBeInTheDocument()
    expect(screen.getByText('글자 수에 맞춰 다듬었어요')).toBeInTheDocument()

    const counter = screen.getByTestId('draft-counter-q2')
    expect(counter).toHaveTextContent('4/10자 (공백 제외)')
    expect(counter).not.toHaveClass('text-destructive')

    const textarea = screen.getByPlaceholderText('초안 예시')
    await user.clear(textarea)
    await user.type(textarea, '가나다라 마바사아 자차카')

    expect(counter).toHaveTextContent('11/10자 (공백 제외)')
    expect(counter).toHaveClass('text-destructive')
  })

  it('handles questions without a character limit and resets textarea when regenerated', () => {
    const unlimitedQuestion: QuestionResponse = {
      id: 'q3',
      order: 1,
      text: '자유 문항입니다.',
      limitIncludesSpaces: true,
      origin: 'POSTING',
    }
    const firstDraft: DraftResponse = {
      questionId: 'q3',
      text: '첫 번째 초안',
      sentences: [],
      charCountWithSpaces: 7,
      charCountWithoutSpaces: 5,
      overLimit: false,
      shortened: false,
      blanks: [],
      coachingComments: [],
    }

    const { rerender } = render(<DraftSection questions={[unlimitedQuestion]} drafts={[firstDraft]} />)
    expect(screen.getByTestId('draft-counter-q3')).toHaveTextContent('7자 (공백 포함)')
    expect(screen.getByPlaceholderText('초안 예시')).toHaveValue('첫 번째 초안')

    rerender(
      <DraftSection
        questions={[unlimitedQuestion]}
        drafts={[{ ...firstDraft, text: '다시 생성된 초안' }]}
      />,
    )
    expect(screen.getByPlaceholderText('초안 예시')).toHaveValue('다시 생성된 초안')
  })
})
