import createClient, { type Middleware } from 'openapi-fetch'
import type { components, paths } from './schema'

export type ProblemDetail = components['schemas']['ProblemDetail']
export type UserResponse = components['schemas']['UserResponse']
export type TokenResponse = components['schemas']['TokenResponse']
export type SignupRequest = components['schemas']['SignupRequest']
export type LoginRequest = components['schemas']['LoginRequest']

export const TOKEN_KEY = 'accessToken'

export const token = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (value: string) => localStorage.setItem(TOKEN_KEY, value),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

const auth: Middleware = {
  onRequest({ request }) {
    const t = token.get()
    if (t) request.headers.set('Authorization', `Bearer ${t}`)
    return request
  },
  onResponse({ request, response }) {
    // 401 on anything except login → token is gone/expired: clear + go to /login.
    if (response.status === 401 && !request.url.endsWith('/api/auth/login')) {
      token.clear()
      window.location.assign('/login')
    }
    return response
  },
}

// Same-origin '/api/...' (Vite dev proxy forwards to http://localhost:8080). The explicit origin
// instead of '' is only so Node's fetch (Vitest) accepts the URL; in the browser it is identical.
export const api = createClient<paths>({ baseUrl: window.location.origin })
api.use(auth)

/** Human-readable message from a ProblemDetail (or a fallback). */
export function problemMessage(
  problem: ProblemDetail | undefined,
  fallback = '요청에 실패했습니다',
): string {
  if (!problem) return fallback
  if (problem.errors?.length)
    return problem.errors.map((e) => `${e.field}: ${e.message}`).join('\n')
  return problem.detail ?? problem.title ?? fallback
}
