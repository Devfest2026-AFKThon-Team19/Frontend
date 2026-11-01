import { HttpResponse, http } from 'msw'
import type { LoginRequest, ProblemDetail, SignupRequest } from '@/api/client'

type User = { id: number; email: string; password: string }

let users: User[] = []
let nextId = 1

/** Reset in-memory state (used by tests). */
export function resetMockDb(seed: Array<{ email: string; password: string }> = []) {
  users = seed.map((u, i) => ({ id: i + 1, ...u }))
  nextId = users.length + 1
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
function fakeJwt(user: User) {
  const b64 = (o: object) =>
    btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  const iat = Math.floor(Date.now() / 1000)
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: String(user.id), email: user.email, iat, exp: iat + 86400 })}.mock`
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
    const user: User = { id: nextId++, email: body.email, password: body.password }
    users.push(user)
    return HttpResponse.json({ id: user.id, email: user.email }, { status: 201 })
  }),

  http.post('/api/auth/login', async ({ request }) => {
    const body = (await request.json()) as LoginRequest
    const user = users.find((u) => u.email === body.email && u.password === body.password)
    if (!user) return problem(401, 'Unauthorized', '/api/auth/login', { detail: 'Bad credentials' })
    return HttpResponse.json({ accessToken: fakeJwt(user), tokenType: 'Bearer', expiresIn: 86400 })
  }),

  http.get('/api/me', ({ request }) => {
    const user = userFromAuth(request)
    if (!user)
      return problem(401, 'Unauthorized', '/api/me', { detail: 'Missing or invalid token' })
    return HttpResponse.json({ id: user.id, email: user.email })
  }),
]
