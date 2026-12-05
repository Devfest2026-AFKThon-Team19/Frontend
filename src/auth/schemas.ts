import { z } from 'zod'

// Mirrors the server-side validation in the auth contract.
export const emailSchema = z.email('올바른 이메일을 입력하세요')
export const passwordSchema = z
  .string()
  .min(8, '비밀번호는 8자 이상이어야 합니다')
  .max(72, '비밀번호는 72자 이하여야 합니다')

export const credentialsSchema = z.object({ email: emailSchema, password: passwordSchema })
export type Credentials = z.infer<typeof credentialsSchema>
