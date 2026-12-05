import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { resetMockDb } from '@/mocks/handlers'
import { renderApp } from '@/test/render'

const user = { email: 'a@b.com', password: 'secret123' }

async function fillAndSubmit(label: string) {
  const u = userEvent.setup()
  await u.type(screen.getByLabelText('이메일'), user.email)
  await u.type(screen.getByLabelText('비밀번호'), user.password)
  await u.click(screen.getByRole('button', { name: label }))
}

describe('LoginPage', () => {
  it('stores the token and navigates to / on success', async () => {
    resetMockDb([user])
    const router = renderApp('/login')
    await fillAndSubmit('로그인')

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(localStorage.getItem('accessToken')).toMatch(/^[\w-]+\.[\w-]+\.mock$/)
    expect(await screen.findByTestId('me-email')).toHaveTextContent(user.email)
  })

  it('shows the server detail on 401', async () => {
    resetMockDb()
    const router = renderApp('/login')
    await fillAndSubmit('로그인')

    expect(await screen.findByRole('alert')).toHaveTextContent('Bad credentials')
    expect(router.state.location.pathname).toBe('/login')
    expect(localStorage.getItem('accessToken')).toBeNull()
  })
})

describe('SignupPage', () => {
  it('shows the server message on 409', async () => {
    resetMockDb([user])
    renderApp('/signup')
    await fillAndSubmit('가입하기')

    expect(await screen.findByRole('alert')).toHaveTextContent('a@b.com is already registered')
  })
})

describe('ProtectedRoute', () => {
  it('redirects to /login without a token', async () => {
    const router = renderApp('/')
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(screen.getByRole('button', { name: '로그인' })).toBeInTheDocument()
  })
})
