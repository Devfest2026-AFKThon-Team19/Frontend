import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useLogout, useMe } from '@/auth/useAuth'

export function HomePage() {
  const me = useMe()
  const logout = useLogout()
  const navigate = useNavigate()

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>홈</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {me.isPending && <p className="text-muted-foreground">불러오는 중…</p>}
          {me.data && (
            <p>
              로그인됨: <span data-testid="me-email">{me.data.email}</span>
            </p>
          )}
          <Button
            variant="outline"
            onClick={() => {
              logout()
              navigate('/login', { replace: true })
            }}
          >
            로그아웃
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}
