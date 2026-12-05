import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach } from 'vitest'
import { resetMockDb } from '@/mocks/handlers'
import { server } from '@/mocks/server'

// Listen at module level (not in beforeAll): the test file's imports (and openapi-fetch's
// captured globalThis.fetch) are evaluated before beforeAll hooks run.
server.listen({ onUnhandledRequest: 'error' })

afterEach(() => {
  server.resetHandlers()
  resetMockDb()
  localStorage.clear()
})
afterAll(() => server.close())
