import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, problemMessage, token, type LoginRequest, type SignupRequest } from '@/api/client'

export const ME_KEY = ['me'] as const

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

export function useMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      const { data, error, response } = await api.GET('/api/me')
      if (error) throw new ApiError(response.status, problemMessage(error))
      return data
    },
    enabled: token.get() !== null,
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}

export function useLogin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (body: LoginRequest) => {
      const { data, error, response } = await api.POST('/api/auth/login', { body })
      if (error) throw new ApiError(response.status, problemMessage(error, '로그인에 실패했습니다'))
      return data
    },
    onSuccess: (data) => {
      token.set(data.accessToken)
      void qc.invalidateQueries({ queryKey: ME_KEY })
    },
  })
}

export function useSignup() {
  return useMutation({
    mutationFn: async (body: SignupRequest) => {
      const { data, error, response } = await api.POST('/api/auth/signup', { body })
      if (error)
        throw new ApiError(response.status, problemMessage(error, '회원가입에 실패했습니다'))
      return data
    },
  })
}

export function useLogout() {
  const qc = useQueryClient()
  return () => {
    token.clear()
    qc.removeQueries({ queryKey: ME_KEY })
  }
}
