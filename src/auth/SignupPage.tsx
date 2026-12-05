import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AuthForm } from './AuthForm'
import { useSignup } from './useAuth'

export function SignupPage() {
  const navigate = useNavigate()
  const signup = useSignup()

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>회원가입</CardTitle>
          <CardDescription>
            이미 계정이 있나요?{' '}
            <Link to="/login" className="underline">
              로그인
            </Link>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuthForm
            submitLabel="가입하기"
            pending={signup.isPending}
            serverError={signup.error?.message ?? null}
            onSubmit={(values) =>
              signup.mutate(values, {
                onSuccess: (user) => {
                  toast.success(`${user.email} 가입 완료. 로그인해 주세요.`)
                  navigate('/login', { replace: true })
                },
              })
            }
          />
        </CardContent>
      </Card>
    </main>
  )
}
