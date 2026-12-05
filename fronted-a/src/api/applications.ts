import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import { requestJson } from './client'
import type {
  ApplicationCreateRequest,
  ApplicationResponse,
  ApplicationStatus,
  ApplicationSummaryResponse,
  DraftCreateRequest,
  ProblemDetail,
} from './types'

export function useCreateApplication(): UseMutationResult<
  ApplicationResponse,
  ProblemDetail,
  ApplicationCreateRequest
> {
  const queryClient = useQueryClient()
  return useMutation<ApplicationResponse, ProblemDetail, ApplicationCreateRequest>({
    mutationFn: (body) =>
      requestJson<ApplicationResponse>('/api/applications', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['application', data.id], data)
      void queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
  })
}

export function useApplication(id: number): UseQueryResult<ApplicationResponse, ProblemDetail> {
  return useQuery<ApplicationResponse, ProblemDetail>({
    queryKey: ['application', id],
    queryFn: () => requestJson<ApplicationResponse>(`/api/applications/${id}`),
    enabled: Number.isFinite(id) && id > 0,
    retry: false,
  })
}

export function useCreateDrafts(
  id: number,
): UseMutationResult<ApplicationResponse, ProblemDetail, DraftCreateRequest> {
  const queryClient = useQueryClient()
  return useMutation<ApplicationResponse, ProblemDetail, DraftCreateRequest>({
    mutationFn: (body) =>
      requestJson<ApplicationResponse>(`/api/applications/${id}/drafts`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['application', id], data)
      void queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
  })
}

export function useApplications(): UseQueryResult<ApplicationSummaryResponse[], ProblemDetail> {
  return useQuery<ApplicationSummaryResponse[], ProblemDetail>({
    queryKey: ['applications'],
    queryFn: () => requestJson<ApplicationSummaryResponse[]>('/api/applications'),
    retry: false,
  })
}

export function useUpdateStatus(): UseMutationResult<
  ApplicationResponse,
  ProblemDetail,
  { id: number; status: ApplicationStatus }
> {
  const queryClient = useQueryClient()
  return useMutation<
    ApplicationResponse,
    ProblemDetail,
    { id: number; status: ApplicationStatus }
  >({
    mutationFn: ({ id, status }) =>
      requestJson<ApplicationResponse>(`/api/applications/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: (data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] })
      queryClient.setQueryData(['application', variables.id], data)
    },
  })
}
