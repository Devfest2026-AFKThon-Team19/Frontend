# 첫자소 FE-A 핸드오프 (`handoff.md`)

> 이 문서는 기획안과 `해커톤 gdg`(`fe-handoff.md`, `specs/*`) 계약 문서를 바탕으로 **FE-A 담당자**가 바로 실행할 수 있도록 정리한 작업 가이드다.  
> **계약(`specs/*`)이 모든 설명보다 우선**하며, 라벨·placeholder·라우트·DTO 이름은 한 글자도 바꾸지 않는다.

---

## 1. 서비스 개요 및 핵심 플로우 (심사 로봇 3단계)

- **서비스명**: 첫자소
- **핵심 컨셉**: 사회 초년생이 정리되지 않은 경험 메모와 채용 공고를 넣으면, 빠진 성과/정보를 **질문으로 되물어** 경험 정리를 돕고 문장별 근거 칩·`[빈칸]`·코칭이 붙은 **예시 초안**을 보여 주는 코치. **최종 글은 사용자가 직접 작성**한다.
- **무로그인·무설치**: 가입/인증 없이 게스트 토큰(`POST /api/auth/guest`)으로 바로 사용, 한 탭 내에서 이동(모달·팝업·새 탭 금지).

### 데모 경로 (= 심사 로봇 검증 3단계)
1. **시작(`/`) → 분석(`/applications/:id`)**:
   - `/`에서 `예시로 체험하기` 클릭 → 예시 공고/메모가 채워지고 분석 요청 실행.
   - 30초 이내 `/applications/:id`로 이동해 `D-n`(2026-12-19 KST 기준), 문항 2개(`500자 이내 (공백 포함)`, `700자 이내 (공백 포함)`), 요구역량·경험 카드 매칭, 코칭 질문이 표시된다.
2. **코칭 질문 답변 → 초안 예시**:
   - placeholder가 `결과:`로 시작하는 첫 번째 textarea에 `출시 후 한 달 동안 가입자 120명` 입력 후 `초안 보기` 클릭.
   - 30초 이내 버튼 아래 `초안 예시` 섹션에 문항별 초안, 글자 수 카운터, 출처 칩, `120`이 포함된 문장이 렌더링된다.
3. **지원 현황(`/applications`)**:
   - 상단 `지원 현황` 링크 클릭 → 방금 작업한 공고가 `D-n` 및 `초안 완료` 상태로 목록에 표시된다.

---

## 2. FE 3명 역할 분할 및 FE-A 소유 파일

> **원칙**: 파일 하나는 담당자 1명만 수정한다. 다른 사람 소유 파일을 고쳐야 할 때는 해당 담당자에게 요청한다.

| 담당 | 역할 | 소유 파일 |
|---|---|---|
| **FE-A (내 담당)** | 골격·라우터·헤더·API 계층(게스트 토큰/401/훅 5개)·MSW 전체·시작 화면(`/`)·타입 생성·배포·로봇 리허설 | `src/routes.tsx`, `src/main.tsx`, `src/api/**`, `src/mocks/**`, `src/lib/labels.ts`, `src/lib/example.ts`, `src/components/AppHeader.tsx`, `src/pages/StartPage.tsx`, `openapi.json`, `vite.config.ts`, `.env*`, 배포 설정 |
| **FE-B** | 코칭 화면 (`/applications/:id`: 회사·직무·D-day 헤더, 문항, 요구역량 매칭, 경험 카드, 코칭 질문 입력칸, `초안 보기` 버튼 + 아래에 C의 `DraftSection` 렌더링) | `src/pages/CoachingPage.tsx`, `src/features/coaching/**` |
| **FE-C** | 초안 예시·지원 현황 (`DraftSection`, `charCount.ts`+테스트, `/applications` 목록 및 `제출 완료로 표시`) | `src/features/drafts/**`, `src/lib/charCount.ts`, `src/pages/ApplicationsPage.tsx`, `src/features/applications/**` |

---

## 3. 타임라인 & FE-A 작업 체크리스트

| 시점 | FE-A 할 일 |
|---|---|
| **0:00–0:20 (최우선)** | 저장소 초기화, 라우트/빈 페이지 생성, DTO 타입·훅 5개·라벨 상수·MSW 기본 골격 `main`에 push → B·C가 `pnpm install && pnpm dev:mock`으로 바로 개발 가능하게 함 |
| **0:20–1:30** | MSW 전체 규약 완성, `AppHeader`, `StartPage` 구현, 게스트 토큰 자동 발급 및 401 재시도 처리 |
| **1:30–2:15** | BE `docs/team/openapi.json` 받아 `pnpm gen:api:local` 실행 후 타입 재수출 전환, 로컬 `fake` BE(`AI_PROVIDER=fake`) 연동 확인 |
| **2:15–2:30** | FE 배포 및 실제 BE URL 연동 |
| **2:30** | **기능 동결** (신규 기능 추가 금지) |
| **2:30–3:00** | 심사 로봇 3단계 리허설, 390px 모바일 화면 캡처, 콘솔 에러 0개 확인, 버그 수정 |

### 0:00–0:20 초기 세팅 상세
1. **저장소 세팅 및 푸시**:
   ```bash
   git clone https://github.com/Lapis0875/hackathon-fe-vite.git Frontend && cd Frontend
   git remote set-url origin https://github.com/Devfest2026-AFKThon-Team19/Frontend.git
   git branch -M main && git push -u origin main
   ```
2. **라우터 (`src/routes.tsx`)**:
   - `/` → `StartPage`
   - `/applications/:id` → `CoachingPage` (빈 컴포넌트 먼저 생성 후 B에게 인계)
   - `/applications` → `ApplicationsPage` (빈 컴포넌트 먼저 생성 후 C에게 인계)
   - 위 세 화면은 **모두 `ProtectedRoute` 밖에** 둔다.
   - 기존 `/login`, `/signup` 라우트는 유지하되 어디에서도 링크하지 않는다.
3. **브랜치/병합 규칙**:
   - `feat/<이름>` 브랜치에서 작업 후 PR로 `main` 병합.
   - 병합 전 필수 통과: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.

---

## 4. 팀 내부 고정 계약 (FE-A 제공)

### 4-1. API 훅 (`src/api/applications.ts`)
시그니처, Query Key, 캐시 갱신 규칙을 정확히 지킨다(B·C가 이 훅만 import해서 사용).

```ts
useCreateApplication(): UseMutationResult<ApplicationResponse, ProblemDetail, ApplicationCreateRequest>
useApplication(id: number): UseQueryResult<ApplicationResponse, ProblemDetail>
// queryKey: ['application', id]

useCreateDrafts(id: number): UseMutationResult<ApplicationResponse, ProblemDetail, DraftCreateRequest>
// 성공 시 ['application', id] 캐시 갱신

useApplications(): UseQueryResult<ApplicationSummaryResponse[], ProblemDetail>
// queryKey: ['applications']

useUpdateStatus(): UseMutationResult<ApplicationResponse, ProblemDetail, { id: number; status: ApplicationStatus }>
// 성공 시 ['applications'] 무효화, ['application', id] 캐시 갱신
```

> **참고**: `DraftSection`(FE-C)과 `countWithSpaces`/`countWithoutSpaces`(FE-C)는 B와 C가 구현하므로 FE-A가 수정하지 않는다.

### 4-2. Enum 라벨 상수 (`src/lib/labels.ts`)
`specs/shared-values.md` 기준(BE가 내려주는 `statusLabel`, `fieldLabel` 외 나머지 라벨):

| 상수명 | 키 → 한글 라벨 |
|---|---|
| `CATEGORY_LABEL` | `REQUIRED` → `필수`, `PREFERRED` → `우대` |
| `SOURCE_TYPE_LABEL` | `CARD` → `경험 카드`, `ANSWER` → `내 답변`, `NONE` → `출처 없음` |
| `VERIFY_NOTE_LABEL` | `NO_SOURCE` → `출처 없음`, `NUMBER_NOT_IN_SOURCE` → `출처에 없는 숫자` |
| `ORIGIN_LABEL` | `DEFAULT` → `기본 문항` (`POSTING`은 표시 없음) |

---

## 5. FE-A 담당 UI 상세 명세 (`AppHeader`, `StartPage`, `example.ts`)

### 5-1. 공통 헤더 (`src/components/AppHeader.tsx`)
- 모든 화면 상단에 노출.
- 링크 텍스트 정확히 **`지원 현황`** (`<a href="/applications">` / Router `Link`) → `/applications` 이동.

### 5-2. 시작 화면 (`src/pages/StartPage.tsx`, `/`)
요소 순서와 `placeholder`·버튼 라벨을 정확히 맞춘다.

1. **첫 번째 버튼 (본문 최상단, 헤더 링크 바로 다음 DOM 위치)**:
   - 라벨: **`예시로 체험하기`**
   - 동작: `src/lib/example.ts`의 예시 공고/예시 메모로 두 textarea를 채운 뒤 `분석하기`와 동일한 API 흐름 실행(`deadline`은 비워 `null` 또는 미전송 처리하여 공고 내 날짜 `2026-12-19`가 추출되도록 함).
2. **채용 공고 textarea**:
   - placeholder: **`채용 공고 전문을 붙여넣으세요`**
   - 전송 필드: `postingText`
3. **경험 메모 textarea**:
   - placeholder: **`경험 메모를 붙여넣으세요 (이력서·포트폴리오 내용, 정리 안 해도 괜찮아요)`**
   - 전송 필드: `memoText`
4. **마감일 text input**:
   - placeholder: **`마감일 (선택, 예: 2026-12-19)`**
   - 전송 필드: `deadline` — **비어 있지 않을 때만** 문자열 전송(빈 값이면 `null` 또는 생략). **브라우저에서 날짜 형식 사전 검증을 하지 않는다.**
5. **분석 버튼**:
   - 라벨: **`분석하기`**
   - 동작:
     - 토큰이 없으면 `POST /api/auth/guest` 먼저 호출.
     - `POST /api/applications` 호출.
     - 대기 중 안내 문구: **`공고와 경험을 분석하고 있어요 (최대 30초)`** 표시 + **`예시로 체험하기`, `분석하기` 두 버튼 모두 비활성화**.
     - `201` 성공 시 `/applications/{id}`로 이동.
     - 실패 시 버튼 아래에 `problemMessage()` 결과 표시(400 검증 실패 시 기존 입력값 유지).

### 5-3. 예시 데이터 (`src/lib/example.ts`, `specs/seed.md` 원문 그대로)

**`EXAMPLE_POSTING` (`postingText`)**:
```text
[예시 공고] 하늘핀테크 2027 상반기 백엔드 개발 신입 채용

■ 모집 직무: 백엔드 개발(신입)
■ 자격 요건
- Java 또는 Kotlin과 Spring Boot로 REST API를 개발해 본 경험
- 관계형 데이터베이스와 SQL에 대한 이해
- 동료와 적극적으로 소통하고 협업하는 태도
■ 우대 사항
- AWS 등 클라우드에 서비스를 배포해 본 경험
■ 접수 기간: 2026년 12월 8일(화) ~ 2026년 12월 19일(토) 23:59
■ 자기소개서 문항
1. 하늘핀테크에 지원한 동기와 입사 후 이루고 싶은 목표를 작성해 주세요. (500자 이내, 공백 포함)
2. 팀 프로젝트에서 의견 충돌을 해결한 경험을 작성해 주세요. (700자 이내, 공백 포함)
```

**`EXAMPLE_MEMO` (`memoText`)**:
```text
[예시 메모]
- 캡스톤디자인(2026년 1학기): 캠퍼스 중고거래 앱 '캠퍼스마켓'. 팀원 4명, 나는 백엔드 담당. Spring Boot, JPA, MySQL로 상품 등록·채팅 API를 만듦
- 프론트 팀원이랑 API 응답 형식 때문에 자주 부딪힘. 노션에 API 명세를 정리하고 매주 화요일 30분씩 맞추는 회의를 하자고 제안함
- 출시는 했는데 결과는 정리 못 함
- GDGoC 백엔드 스터디 6개월 운영
```

---

## 6. API 계층, 인증, 에러, 타입 규약 (`src/api/**`)

### 6-1. 엔드포인트 6개 (Base Path: `/api`)
| 메서드·경로 | 인증 | 요청 | 성공 응답 | 에러 |
|---|---|---|---|---|
| `POST /api/auth/guest` | public | 바디 없음 | `201` `TokenResponse` | — |
| `POST /api/applications` | Bearer | `ApplicationCreateRequest` | `201` `ApplicationResponse` (`status: ANALYZED`, `drafts: []`) | 400, 401, 502 |
| `GET /api/applications/{id}` | Bearer | — | `200` `ApplicationResponse` | 400, 401, 404 |
| `POST /api/applications/{id}/drafts` | Bearer | `DraftCreateRequest` | `200` `ApplicationResponse` (`drafts` 채움, `SUBMITTED`가 아니면 `DRAFTED`) | 400, 401, 404, 502 |
| `GET /api/applications` | Bearer | — | `200` `ApplicationSummaryResponse[]` (페이징 없음, 서버 정렬 유지) | 401 |
| `PATCH /api/applications/{id}/status` | Bearer | `StatusUpdateRequest` | `200` `ApplicationResponse` | 400, 401, 404 |

### 6-2. 게스트 인증 & 401 재시도 (`src/api/client.ts`)
- 토큰 저장 위치: `localStorage["accessToken"]`, 요청 헤더: `Authorization: Bearer <jwt>`.
- 토큰이 없으면 `POST /api/auth/guest`를 호출해 저장한 뒤 API 요청 진행.
- **401 응답 시**: 저장된 토큰 삭제 → `POST /api/auth/guest` 재발급 → 원래 요청을 **1회 재시도**. 두 번째도 401이면 `problemMessage()` 표시.
- **주의**: boilerplate `client.ts`에 있는 `/login` 리다이렉트 코드를 반드시 제거한다.

### 6-3. 타임아웃 & AI 대기
- `POST /api/applications`와 `POST /api/applications/{id}/drafts`는 OpenAI 호출 포함 최대 **25초** 소요.
- **FE 요청 타임아웃은 60초 이상**으로 설정한다(기본 10초/30초 타임아웃이면 끊길 수 있음).

### 6-4. 에러 본문 & `problemMessage()` (`specs/errors.md`)
BE 에러 응답은 RFC 9457 `application/problem+json` 형식 (`{ type, title, status, detail, instance, errors?, reason? }`).
- **`problemMessage()` 변환 우선순위**:
  1. `errors` 배열이 있으면 각 항목을 `<field>: <message>` 형식으로 변환
  2. 없으면 `detail`
  3. 없으면 `title`
  4. 모두 없으면 `요청에 실패했습니다`
- **상태별 처리**:
  - `400` (유효성 검증 실패): 폼 아래 표시, 입력값 유지. (**FE는 `postingText`, `memoText`, `deadline`, `answer` 길이나 빈값을 사전 검증하지 않고 서버 400을 그대로 표시**)
  - `400` (잘못된 요청/상태 전이), `404`: 토스트로 표시 (404는 `/applications` 목록으로 이동).
  - `502` (`AI service unavailable`): 요청을 보낸 버튼 아래에 `detail`(`AI 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요.`) 표시 및 버튼 재활성화.

### 6-5. DTO & OpenAPI 타입 생성 (`src/api/types.ts`, `src/api/schema.d.ts`)
- **0:00–1:30**: `specs/api.md` DTO 이름 그대로 `src/api/types.ts`에 수동 타입 작성.
  - 주요 DTO 이름: `TokenResponse`, `ApplicationCreateRequest`, `DraftCreateRequest`, `AnswerRequest`, `StatusUpdateRequest`, `ApplicationResponse`, `ApplicationSummaryResponse`, `QuestionResponse`, `RequirementResponse`, `ExperienceCardResponse`, `CoachingQuestionResponse`, `DraftResponse`, `DraftSentenceResponse`, `ProblemDetail`, `ApplicationStatus`.
- **1:30 이후 (`openapi.json` 수신 시)**:
  1. BE 저장소 `docs/team/openapi.json`을 FE 루트 `openapi.json`으로 복사.
  2. `pnpm gen:api:local` 실행 → `src/api/schema.d.ts` 자동 생성 (**직접 편집 금지**).
  3. `src/api/types.ts`를 `components['schemas'][...]` 재수출로 교체 (예: `ApplicationStatus`처럼 별도 enum 스키마가 없으면 `ApplicationResponse['status']`로 별칭).
- **Null 처리 규칙**: OpenAPI에서 nullable 필드는 TS에서 `field?:`로 생성되지만 실제 JSON에서는 `null`로 온다. **`null`과 `undefined`를 동일하게 "없음"으로 처리**한다.

---

## 7. MSW 목 핸들러 규약 (`src/mocks/handlers.ts`)

BE 완성 전까지 B·C가 개발/테스트할 수 있도록 `specs/seed.md` 규칙대로 구현한다.

1. **저장소**: 토큰(또는 세션) 기준 메모리(Map)에 `ApplicationResponse` 목록 보관. 초기 상태는 **비어 있음**.
2. **ID 규칙**: 애플리케이션 `id`는 1부터 순차 증가. 중첩 ID는 `q1…`, `r1…`, `c1…`, `cq1…` 형태.
3. **`POST /api/auth/guest`**: `201` `{ "accessToken": "mock-jwt-...", "tokenType": "Bearer", "expiresIn": 604800 }`.
4. **`POST /api/applications`**:
   - **에러 시뮬레이션**:
     - `postingText` 또는 `memoText`가 비었거나 공백만 있으면 `400` 반환 (`errors: [{ field, message: "must not be blank" }]`).
     - `postingText`에 `__AI_FAIL__`이 포함되면 `502` 반환 (`detail: "AI 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요."`, `reason: "TIMEOUT"`).
   - **정상 응답**: **1.5초 지연** 후 `seed.md` 예시 데이터 기반 `ApplicationResponse` 반환 (`status: "ANALYZED"`, `statusLabel: "분석 완료"`, `drafts: []`, `coachingQuestions[].answer: null`). 입력으로 `deadline`이 오면 반영하고 `daysLeft`/`ddayLabel` 계산, 없으면 `2026-12-19` 기준 반환.
5. **`GET /api/applications/{id}`**: 없는 `id`면 `404` ProblemDetail (`Application <id> not found`), 있으면 `200` 반환.
6. **`POST /api/applications/{id}/drafts`**:
   - 전달된 `answers`로 해당 `cqId`의 `answer`를 덮어씀.
   - `seed.md`의 `drafts` 예시 구조를 채워 반환 (가능하면 사용자가 입력한 `answer` 텍스트가 초안 문장에 반영되도록 구성해 M2 데모 확인 가능하게 함).
   - 기존 상태가 `SUBMITTED`였으면 `SUBMITTED` 유지, 그 외에는 `status: "DRAFTED"`, `statusLabel: "초안 완료"`.
7. **`GET /api/applications`**:
   - 저장된 목록을 `ApplicationSummaryResponse[]`로 반환.
   - 정렬: `deadline` 오름차순(`null`은 맨 뒤), 동률이면 `id` 내림차순.
8. **`PATCH /api/applications/{id}/status`**:
   - `status`와 `statusLabel`(`ANALYZED`→`분석 완료`, `DRAFTED`→`초안 완료`, `SUBMITTED`→`제출 완료`) 갱신 후 `200` 반환.

---

## 8. 심사 로봇 필수 규칙 (FE-A 검증 책임)

아래 항목 중 하나라도 어기면 심사 점수가 깎인다.

- [ ] **모든 `input`과 `textarea`에 `placeholder` 존재** (로봇은 `<label>`을 읽지 못함).
- [ ] **클릭 가능한 요소는 `button`과 `a`(또는 `[role=button]`)만 사용**.
- [ ] **금지 요소 미사용**: `div` onClick, `<select>`, `contenteditable`, 새 탭(`target="_blank"`), `alert`/`confirm`/모달 팝업, 파일 업로드.
- [ ] **DOM 순서**: 핵심 버튼이 인터랙티브 요소 앞 60개 이내에 위치 (시작 화면은 `AppHeader`의 `지원 현황` 링크 바로 다음에 `예시로 체험하기` 버튼 배치).
- [ ] **스크롤 방향**: 로봇은 아래로만 스크롤하므로, 액션 결과는 누른 버튼 **아래** 또는 새 화면 **위쪽**에 배치.
- [ ] **모바일 대응**: **390px** 폭(기획안 기준 360px 포함)에서 단일 컬럼으로 깨짐 없이 표시.
- [ ] **콘솔 무오류**: 데모 3단계 전체 경로에서 `console.error` **0개**.
- [ ] **더미 텍스트 금지**: `lorem ipsum` 등 임시 문구 사용 금지 (예시 데이터는 이미 `[예시]` 라벨 포함).

---

## 9. 로컬 BE 연동 & 배포 가이드 (`FE-A`)

### 9-1. 로컬 BE(Fake AI) 연동 확인 (1:30 시점)
- BE 저장소 clone 후 Java 21 환경에서 실행:
  ```bash
  AI_PROVIDER=fake ./gradlew bootRun
  ```
- FE는 `pnpm dev` 실행 (`vite.config.ts`에서 `/api` → `http://localhost:8080` 프록시 설정 확인).
- `fake` AI에서도 `__AI_FAIL__` 입력 시 502 에러 테스트 가능.

### 9-2. 프로덕션 배포 (2:15 시점)
- **권장 방식 — 같은 도메인(홈 서버 리버스 프록시)**:
  - `pnpm build`로 생성한 `dist/` 정적 파일과 `/api/*` → BE를 하나의 도메인 아래 묶어 서빙.
  - CORS 설정이 필요 없고, 25초 AI 요청이 프록시에서 끊기지 않는다.
- **대안 — 분리 도메인 (예: Vercel)**:
  1. `src/api/client.ts`의 `baseUrl`을 `import.meta.env.VITE_API_BASE_URL ?? window.location.origin`으로 설정하고, 환경변수 `VITE_API_BASE_URL`에 BE 공개 URL 기입.
  2. BE 팀장에게 `.env`의 `CORS_ALLOWED_ORIGINS`에 FE 배포 origin(예: `https://*.vercel.app`) 추가 요청.
  3. **주의: Vercel rewrite는 25초 요청 타임아웃 위험 때문에 절대 쓰지 않는다.**

### 9-3. 배포 직후 최종 확인 (2:30–3:00)
1. 배포된 공개 URL에서 1절의 **데모 경로 3단계**를 처음부터 끝까지 직접 통과 확인.
2. Chrome DevTools 등에서 **390px** 뷰포트 모바일 화면 캡처 및 가로 스크롤/겹침 없음 확인.
3. DevTools Console에서 에러(`console.error`) 0개 확인.
4. 확정된 **배포 URL**과 **팀명/팀원**을 기획안 상단에 반영.
