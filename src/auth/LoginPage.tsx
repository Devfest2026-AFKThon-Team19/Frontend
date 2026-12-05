import { Link, useNavigate } from 'react-router'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AuthForm } from './AuthForm'
import { useLogin } from './useAuth'

export function LoginPage() {
  const navigate = useNavigate()
  const login = useLogin()

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>로그인</CardTitle>
          <CardDescription>
            계정이 없나요?{' '}
            <Link to="/signup" className="underline">
              회원가입
            </Link>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuthForm
            submitLabel="로그인"
            pending={login.isPending}
            serverError={login.error?.message ?? null}
            onSubmit={(values) =>
              login.mutate(values, { onSuccess: () => navigate('/', { replace: true }) })
            }
          />
        </CardContent>
      </Card>
    </main>
  )
}
