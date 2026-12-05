import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { ApplicationSummaryResponse, StatusUpdateRequest } from '@/api/types'
import { Toaster } from '@/components/ui/sonner'
import { problem } from '@/mocks/handlers'
import { server } from '@/mocks/server'
import { ApplicationsPage } from '@/pages/ApplicationsPage'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

function renderApplicationsPage() {
  const router = createMemoryRouter(
    [
      { path: '/applications', Component: ApplicationsPage },
      { path: '/', element: <div>시작 화면</div> },
      { path: '/applications/:id', element: <div>코칭 화면</div> },
    ],
    { initialEntries: ['/applications'] },
  )
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>,
  )
  return router
}

function setupGuestHandler() {
  return http.post('/api/auth/guest', () =>
    HttpResponse.json(
      { accessToken: 'guest.token.mock', tokenType: 'Bearer', expiresIn: 604800 },
      { status: 201 },
    ),
  )
}

describe('ApplicationsPage', () => {
  it('renders empty state with link to / when there are no applications', async () => {
    server.use(
      setupGuestHandler(),
      http.get('/api/applications', () => HttpResponse.json([])),
    )

    const router = renderApplicationsPage()

    expect(await screen.findByText('아직 분석한 공고가 없어요')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: '공고 분석하러 가기' })
    expect(link).toHaveAttribute('href', '/')

    await userEvent.setup().click(link)
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('lists applications in response order, displays labels/fallback, and marks submitted without reload', async () => {
    let rows: ApplicationSummaryResponse[] = [
      {
        id: 2,
        companyName: '하늘핀테크',
        positionTitle: '백엔드 개발(신입)',
        deadline: '2026-12-19',
        daysLeft: 14,
        ddayLabel: 'D-14',
        status: 'DRAFTED',
        statusLabel: '초안 완료',
        createdAt: '2026-12-05T05:00:00Z',
        updatedAt: '2026-12-05T05:01:00Z',
        questionCount: 2,
      },
      {
        id: 1,
        companyName: null as unknown as undefined,
        positionTitle: '프론트엔드 개발',
        deadline: null as unknown as undefined,
        daysLeft: null as unknown as undefined,
        ddayLabel: '마감일 미정',
        status: 'SUBMITTED',
        statusLabel: '제출 완료',
        createdAt: '2026-12-04T05:00:00Z',
        updatedAt: '2026-12-04T05:01:00Z',
        questionCount: 1,
      },
    ]

    let patchPayload: StatusUpdateRequest | null = null

    server.use(
      setupGuestHandler(),
      http.get('/api/applications', () => HttpResponse.json(rows)),
      http.patch('/api/applications/:id/status', async ({ params, request }) => {
        const id = Number(params.id)
        patchPayload = (await request.json()) as StatusUpdateRequest
        rows = rows.map((row) =>
          row.id === id
            ? { ...row, status: patchPayload!.status, statusLabel: '제출 완료' }
            : row,
        )
        const updated = rows.find((row) => row.id === id)!
        return HttpResponse.json({
          ...updated,
          postingText: '',
          memoText: '',
          questions: [],
          requirements: [],
          cards: [],
          coachingQuestions: [],
          drafts: [],
        })
      }),
    )

    renderApplicationsPage()

    const listItems = await screen.findAllByRole('listitem')
    expect(listItems).toHaveLength(2)

    // Preserves response order (id 2 before id 1)
    const firstRow = listItems[0]
    expect(within(firstRow).getByRole('link', { name: '하늘핀테크 · 백엔드 개발(신입)' })).toHaveAttribute(
      'href',
      '/applications/2',
    )
    expect(within(firstRow).getByText('D-14')).toBeInTheDocument()
    expect(within(firstRow).getByText('2026년 12월 19일')).toBeInTheDocument()
    expect(within(firstRow).getByText('초안 완료')).toBeInTheDocument()
    const submitBtn = within(firstRow).getByRole('button', { name: '제출 완료로 표시' })

    // Already submitted row uses company fallback and hides submit button
    const secondRow = listItems[1]
    expect(within(secondRow).getByRole('link', { name: '회사명 미정 · 프론트엔드 개발' })).toHaveAttribute(
      'href',
      '/applications/1',
    )
    expect(within(secondRow).getByText('마감일 미정')).toBeInTheDocument()
    expect(within(secondRow).getByText('제출 완료')).toBeInTheDocument()
    expect(within(secondRow).queryByRole('button', { name: '제출 완료로 표시' })).not.toBeInTheDocument()

    // Click '제출 완료로 표시' -> updates row without reload and hides button
    await userEvent.setup().click(submitBtn)

    await waitFor(() => expect(within(firstRow).getByText('제출 완료')).toBeInTheDocument())
    expect(patchPayload).toEqual({ status: 'SUBMITTED' })
    expect(within(firstRow).queryByRole('button', { name: '제출 완료로 표시' })).not.toBeInTheDocument()
  })

  it('shows server error message when marking submitted fails', async () => {
    const rows: ApplicationSummaryResponse[] = [
      {
        id: 1,
        companyName: '하늘핀테크',
        positionTitle: '백엔드 개발(신입)',
        deadline: '2026-12-19',
        daysLeft: 14,
        ddayLabel: 'D-14',
        status: 'ANALYZED',
        statusLabel: '분석 완료',
        createdAt: '2026-12-05T05:00:00Z',
        updatedAt: '2026-12-05T05:01:00Z',
        questionCount: 2,
      },
    ]

    server.use(
      setupGuestHandler(),
      http.get('/api/applications', () => HttpResponse.json(rows)),
      http.patch('/api/applications/:id/status', () =>
        problem(404, 'Application not found', '/api/applications/1/status', {
          detail: 'Application 1 not found',
        }),
      ),
    )

    renderApplicationsPage()

    const submitBtn = await screen.findByRole('button', { name: '제출 완료로 표시' })
    await userEvent.setup().click(submitBtn)

    expect(await screen.findByText('Application 1 not found')).toBeInTheDocument()
  })

  it('shows error alert when fetching applications fails', async () => {
    server.use(
      setupGuestHandler(),
      http.get('/api/applications', () =>
        problem(500, 'Internal Server Error', '/api/applications', {
          detail: '목록을 불러올 수 없습니다.',
        }),
      ),
    )

    renderApplicationsPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('목록을 불러올 수 없습니다.')
  })
})
