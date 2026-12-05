import createClient, { type Middleware } from 'openapi-fetch'
import type { paths } from './schema'
import type {
  LoginRequest,
  ProblemDetail,
  SignupRequest,
  TokenResponse,
  UserResponse,
} from './types'

export type {
  LoginRequest,
  ProblemDetail,
  SignupRequest,
  TokenResponse,
  UserResponse,
} from './types'

export const TOKEN_KEY = 'accessToken'

export const token = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (value: string) => localStorage.setItem(TOKEN_KEY, value),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

// Supports both same-origin proxy (default) and cross-origin BE deployment via VITE_API_BASE_URL.
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
export const API_BASE_URL = rawBaseUrl ? rawBaseUrl.replace(/\/+$/, '') : window.location.origin

const DEFAULT_TIMEOUT_MS = 65_000

const auth: Middleware = {
  onRequest({ request }) {
    const t = token.get()
    if (t) request.headers.set('Authorization', `Bearer ${t}`)
    return request
  },
  onResponse({ response }) {
    if (response.status === 401) {
      token.clear()
    }
    return response
  },
}

export const api = createClient<paths>({ baseUrl: API_BASE_URL })
api.use(auth)

let guestTokenPromise: Promise<string> | null = null

async function parseProblem(response: Response): Promise<ProblemDetail> {
  try {
    const data = (await response.json()) as ProblemDetail
    if (data && typeof data === 'object') {
      return { status: response.status, ...data }
    }
  } catch {
    // Non-JSON error body (e.g. proxy or 5xx HTML)
  }
  return {
    status: response.status,
    title: response.statusText || undefined,
  }
}

export async function issueGuestToken(): Promise<string> {
  if (!guestTokenPromise) {
    guestTokenPromise = (async () => {
      const response = await fetch(`${API_BASE_URL}/api/auth/guest`, {
        method: 'POST',
      })
      if (!response.ok) {
        throw await parseProblem(response)
      }
      const data = (await response.json()) as TokenResponse
      token.set(data.accessToken)
      return data.accessToken
    })().finally(() => {
      guestTokenPromise = null
    })
  }
  return guestTokenPromise
}

export async function ensureGuestToken(): Promise<string> {
  const existing = token.get()
  if (existing) return existing
  return issueGuestToken()
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw {
        status: 502,
        title: 'AI service unavailable',
        detail: '요청 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.',
        reason: 'TIMEOUT',
      } satisfies ProblemDetail
    }
    throw {
      title: 'Network error',
      detail: '서버와 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
    } satisfies ProblemDetail
  } finally {
    window.clearTimeout(timer)
  }
}

export async function requestJson<T>(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, headers: initHeaders, ...rest } = init

  const send = async (bearerToken: string) => {
    const headers = new Headers(initHeaders)
    headers.set('Authorization', `Bearer ${bearerToken}`)
    if (rest.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
    return fetchWithTimeout(`${API_BASE_URL}${path}`, { ...rest, headers }, timeoutMs)
  }

  let currentToken = await ensureGuestToken()
  let response = await send(currentToken)

  // On 401: clear stale token, issue a new guest token, and retry once.
  if (response.status === 401) {
    token.clear()
    currentToken = await issueGuestToken()
    response = await send(currentToken)
  }

  if (!response.ok) {
    throw await parseProblem(response)
  }

  return (await response.json()) as T
}

/** Human-readable message from a ProblemDetail (or a fallback). */
export function problemMessage(
  problem: ProblemDetail | undefined,
  fallback = '요청에 실패했습니다',
): string {
  if (!problem) return fallback
  if (problem.errors?.length) {
    return problem.errors.map((e) => `${e.field}: ${e.message}`).join('\n')
  }
  return problem.detail ?? problem.title ?? fallback
}
