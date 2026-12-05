import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { credentialsSchema, type Credentials } from './schemas'

type Props = {
  submitLabel: string
  pending: boolean
  serverError: string | null
  onSubmit: (values: Credentials) => void
}

/** Shared email/password form used by LoginPage and SignupPage. */
export function AuthForm({ submitLabel, pending, serverError, onSubmit }: Props) {
  const form = useForm<Credentials>({
    resolver: zodResolver(credentialsSchema),
    defaultValues: { email: '', password: '' },
  })
  const { errors } = form.formState

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">이메일</FieldLabel>
          <Input id="email" type="email" autoComplete="email" {...form.register('email')} />
          <FieldError errors={[errors.email]} />
        </Field>
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">비밀번호</FieldLabel>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            {...form.register('password')}
          />
          <FieldError errors={[errors.password]} />
        </Field>
        {serverError && <FieldError className="whitespace-pre-line">{serverError}</FieldError>}
        <Button type="submit" disabled={pending} className="w-full">
          {submitLabel}
        </Button>
      </FieldGroup>
    </form>
  )
}
