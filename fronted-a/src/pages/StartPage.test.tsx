import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { EXAMPLE_MEMO, EXAMPLE_POSTING } from '@/lib/example'
import { renderApp } from '@/test/render'

describe('StartPage', () => {
  it('renders header link and example button in order with exact placeholders', () => {
    renderApp('/')

    const navLink = screen.getByRole('link', { name: '지원 현황' })
    const exampleButton = screen.getByRole('button', { name: '예시로 체험하기' })
    expect(navLink).toHaveAttribute('href', '/applications')
    expect(
      navLink.compareDocumentPosition(exampleButton) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    expect(screen.getByPlaceholderText('채용 공고 전문을 붙여넣으세요')).toBeInTheDocument()
    expect(
      screen.getByPlaceholderText('경험 메모를 붙여넣으세요 (이력서·포트폴리오 내용, 정리 안 해도 괜찮아요)'),
    ).toBeInTheDocument()
    expect(screen.getByPlaceholderText('마감일 (선택, 예: 2026-12-19)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '분석하기' })).toBeInTheDocument()
  })

  it('fills example texts, issues a guest token, and navigates to /applications/:id', async () => {
    const u = userEvent.setup()
    const router = renderApp('/')

    await u.click(screen.getByRole('button', { name: '예시로 체험하기' }))

    expect(screen.getByPlaceholderText('채용 공고 전문을 붙여넣으세요')).toHaveValue(
      EXAMPLE_POSTING,
    )
    expect(
      screen.getByPlaceholderText('경험 메모를 붙여넣으세요 (이력서·포트폴리오 내용, 정리 안 해도 괜찮아요)'),
    ).toHaveValue(EXAMPLE_MEMO)

    await waitFor(() => expect(router.state.location.pathname).toBe('/applications/1'))
    expect(localStorage.getItem('accessToken')).toMatch(/^[\w-]+\.[\w-]+\.mock$/)
  })

  it('shows server validation errors on empty submit and keeps inputs', async () => {
    const u = userEvent.setup()
    renderApp('/')

    const deadlineInput = screen.getByPlaceholderText('마감일 (선택, 예: 2026-12-19)')
    await u.type(deadlineInput, '2026-12-19')
    await u.click(screen.getByRole('button', { name: '분석하기' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('postingText: must not be blank')
    expect(alert).toHaveTextContent('memoText: must not be blank')
    expect(deadlineInput).toHaveValue('2026-12-19')
  })

  it('shows 502 detail message when AI fails', async () => {
    const u = userEvent.setup()
    renderApp('/')

    await u.type(
      screen.getByPlaceholderText('채용 공고 전문을 붙여넣으세요'),
      '__AI_FAIL__ 백엔드 공고',
    )
    await u.type(
      screen.getByPlaceholderText('경험 메모를 붙여넣으세요 (이력서·포트폴리오 내용, 정리 안 해도 괜찮아요)'),
      '프로젝트 메모',
    )
    await u.click(screen.getByRole('button', { name: '분석하기' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'AI 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요.',
    )
  })
})
