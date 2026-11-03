# hackathon-fe-vite

[English](README.md) | **한국어**

해커톤용 Vite + React 프론트엔드 보일러플레이트. 회원가입·로그인·보호된 홈 화면이 짝이 되는 백엔드와 바로 연동되고, 백엔드가 아직 없으면 브라우저 안의 모의 서버로 돌아갑니다. 클론하고 화면부터 만드세요.

짝이 되는 백엔드: [hackathon-be-spring](https://github.com/Lapis0875/hackathon-be-spring). 두 저장소는 하나의 API 계약 [`docs/auth-contract.md`](https://github.com/Lapis0875/hackathon-be-spring/blob/main/docs/auth-contract.md)를 따릅니다.

## 포함된 것

| 영역            | 선택                                                                                                             |
| --------------- | ---------------------------------------------------------------------------------------------------------------- |
| 빌드            | Vite 7, React 19, TypeScript(strict), pnpm                                                                       |
| UI              | Tailwind v4, shadcn/ui (`button`, `input`, `label`, `card`, `field`, `separator`, `sonner`)                      |
| 라우팅 / 데이터 | react-router v7(`createBrowserRouter`), TanStack Query v5                                                        |
| API 클라이언트  | `openapi-typescript` + `openapi-fetch`: 백엔드 `/v3/api-docs`에서 타입을 생성하므로 모든 요청/응답에 타입이 붙음 |
| 폼              | react-hook-form + zod                                                                                            |
| 모킹 / 테스트   | MSW v2(`pnpm dev:mock`과 테스트가 공유), Vitest 4 + Testing Library                                              |
| 린트 / 포맷     | ESLint, Prettier                                                                                                 |

인증 모델: access token 하나만 `localStorage["accessToken"]`에 저장. 401이 오면 토큰을 지우고 `/login`으로 이동. 리프레시 토큰 없음.

의도적으로 뺀 것: SSR/Next.js, 리프레시 토큰, i18n, Storybook, CI.

## 실행

Node 20 이상, pnpm 필요.

```bash
pnpm install
pnpm dev        # http://localhost:5173 — /api → http://localhost:8080 프록시 (백엔드 실행 필요)
pnpm dev:mock   # 동일하지만 MSW가 브라우저에서 /api/* 를 응답. 백엔드 불필요
```

검사: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`

## 환경 변수

`.env.example`을 `.env`로 복사해서 사용(git 제외).

| 변수            | 기본값  | 설명                                                              |
| --------------- | ------- | ----------------------------------------------------------------- |
| `VITE_USE_MOCK` | `false` | `true`면 MSW가 `/api/*`를 가로챕니다. `pnpm dev:mock`이 자동 설정 |

## 프로젝트 구성

```
src/
  main.tsx             QueryClient, 라우터, MSW 부트스트랩(VITE_USE_MOCK=true일 때)
  routes.tsx           /login, /signup, / (보호됨)
  api/client.ts        openapi-fetch 클라이언트: Bearer 토큰 첨부, 401 처리, ProblemDetail용 problemMessage()
  api/schema.d.ts      openapi-typescript 생성 파일 — 직접 수정 금지
  auth/                useAuth(useMe / useLogin / useSignup / useLogout), ProtectedRoute, LoginPage, SignupPage, AuthForm, zod 스키마
  pages/HomePage.tsx   로그인 후 첫 화면(이메일 + 로그아웃)
  mocks/               MSW 핸들러(메모리 사용자, 가짜 JWT). browser.ts는 개발용, server.ts는 테스트용
  components/ui/       shadcn/ui 컴포넌트 (pnpm dlx shadcn@latest add <name>)
  test/                Vitest 설정과 render 헬퍼
openapi.json           `pnpm gen:api:local`이 쓰는 백엔드 스펙 스냅샷
```

## 참조 팩

`docs/refs/`에 위 라이브러리(React, Vite, Tailwind, shadcn/ui, React Router, TanStack Query, openapi-fetch, React Hook Form, Zod, Vitest, Testing Library, MSW, ESLint, Prettier 등)의 공식 문서를 Context7에서 받아 둔 스냅샷이 있습니다. [`docs/refs/INDEX.md`](docs/refs/INDEX.md)에서 시작하세요. 주제별 문서 버전, 프로젝트 버전, 고정된 Context7 ID가 정리되어 있습니다.

아직 의존성은 아니지만 해커톤 기능에 자주 쓰는 라이브러리도 포함했습니다: 브라우저 CSV·스프레드시트(Papa Parse, SheetJS), 표와 대용량 목록(TanStack Table + shadcn data table, TanStack Virtual), 대시보드와 입력 폼(shadcn charts + Recharts, date-fns, shadcn date picker + React DayPicker, Zustand), E2E 테스트(Playwright). `INDEX.md`에서 이 항목들은 "Not a dependency yet"로 표시되고 설치할 npm 버전이 함께 적혀 있습니다.

의존성은 Context7 스냅샷이 있는 정확한 버전으로 고정했습니다. 그래서 문서와 코드의 버전이 일치합니다. 해당 메이저의 스냅샷이 없는 라이브러리(Tailwind v4, Radix, React Hook Form, `@hookform/resolvers` v7, openapi-fetch/openapi-typescript)는 기본 브랜치 문서를 사용하며, `INDEX.md`에 표시해 두었습니다.

갱신·추가: `docs/refs/manifest.json`을 수정한 뒤 `node scripts/fetch-refs.mjs` 실행(`--force` 재수집, `--only <text>` 필터). Node 22.13 이상과 `npx ctx7 login`(또는 `CONTEXT7_API_KEY`)이 필요하고, 항목 하나당 Context7 API 호출 1회를 씁니다.

## 확장하기

### 백엔드에 엔드포인트가 추가됐을 때 → 타입 재생성

```bash
pnpm gen:api         # 실행 중인 백엔드(http://localhost:8080/v3/api-docs)에서 생성
pnpm gen:api:local   # 저장소의 openapi.json에서 생성
```

이후 `api.GET('/api/todos')`처럼 쓰면 경로와 본문까지 타입이 맞춰집니다.

### 조회 훅 추가

```ts
// src/todos/useTodos.ts
import { useQuery } from '@tanstack/react-query'
import { api, problemMessage } from '@/api/client'

export function useTodos() {
  return useQuery({
    queryKey: ['todos'],
    queryFn: async () => {
      const { data, error } = await api.GET('/api/todos')
      if (error) throw new Error(problemMessage(error))
      return data
    },
  })
}
```

### 페이지 추가

1. `src/pages/TodosPage.tsx` 작성
2. `src/routes.tsx`에 등록. 로그인이 필요하면 `ProtectedRoute` 아래에:

```ts
{ Component: ProtectedRoute, children: [{ path: '/', Component: HomePage }, { path: '/todos', Component: TodosPage }] }
```

### 모의 핸들러 추가

`src/mocks/handlers.ts`의 `handlers` 배열에 `http.get('/api/todos', ...)` 추가. `pnpm dev:mock`과 테스트에 모두 적용됩니다.

### 폼 추가

`src/auth/AuthForm.tsx`를 따라 zod 스키마 → `zodResolver` → `Field` / `FieldError`. 서버의 ProblemDetail(`detail`, `errors[]`)은 `problemMessage()`가 문자열로 바꿔줍니다.

## 라이선스

MIT
