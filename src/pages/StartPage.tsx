import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useCreateApplication } from '@/api/applications'
import { problemMessage } from '@/api/client'
import { AppHeader } from '@/components/AppHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EXAMPLE_MEMO, EXAMPLE_POSTING } from '@/lib/example'

export function StartPage() {
  const navigate = useNavigate()
  const createApplication = useCreateApplication()

  const [postingText, setPostingText] = useState('')
  const [memoText, setMemoText] = useState('')
  const [deadline, setDeadline] = useState('')

  const submitApplication = (posting: string, memo: string, deadlineInput: string) => {
    const trimmedDeadline = deadlineInput.trim()
    createApplication.mutate(
      {
        postingText: posting,
        memoText: memo,
        deadline: trimmedDeadline ? trimmedDeadline : null,
      },
      {
        onSuccess: (data) => {
          navigate(`/applications/${data.id}`)
        },
      },
    )
  }

  const handleTryExample = () => {
    setPostingText(EXAMPLE_POSTING)
    setMemoText(EXAMPLE_MEMO)
    setDeadline('')
    submitApplication(EXAMPLE_POSTING, EXAMPLE_MEMO, '')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    submitApplication(postingText, memoText, deadline)
  }

  const isPending = createApplication.isPending

  return (
    <div className="min-h-svh bg-background">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6">
        <section className="flex flex-col gap-3">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            경험 정리부터 자소서 초안 코칭까지
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            정리되지 않은 경험 메모와 채용 공고를 넣으면, 빠진 부분을 질문으로 되물어 경험을
            구조화하고 근거가 표시된 예시 초안을 보여 드려요. 최종 글은 직접 작성하실 수 있습니다.
          </p>
          <div>
            <Button
              type="button"
              variant="secondary"
              onClick={handleTryExample}
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              예시로 체험하기
            </Button>
          </div>
        </section>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">공고와 경험 메모 입력</CardTitle>
            <CardDescription>
              로그인이나 별도 설정 없이 바로 분석을 시작할 수 있습니다.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="posting-text">채용 공고</Label>
                <textarea
                  id="posting-text"
                  name="postingText"
                  rows={8}
                  value={postingText}
                  onChange={(e) => setPostingText(e.target.value)}
                  placeholder="채용 공고 전문을 붙여넣으세요"
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="memo-text">경험 메모</Label>
                <textarea
                  id="memo-text"
                  name="memoText"
                  rows={6}
                  value={memoText}
                  onChange={(e) => setMemoText(e.target.value)}
                  placeholder="경험 메모를 붙여넣으세요 (이력서·포트폴리오 내용, 정리 안 해도 괜찮아요)"
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="deadline-input">마감일 (선택)</Label>
                <Input
                  id="deadline-input"
                  name="deadline"
                  type="text"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  placeholder="마감일 (선택, 예: 2026-12-19)"
                />
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
                  분석하기
                </Button>

                {isPending && (
                  <p role="status" className="text-sm text-muted-foreground">
                    공고와 경험을 분석하고 있어요 (최대 30초)
                  </p>
                )}

                {createApplication.isError && (
                  <p
                    role="alert"
                    className="whitespace-pre-line rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    {problemMessage(createApplication.error)}
                  </p>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
