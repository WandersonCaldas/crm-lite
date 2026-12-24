import { MutationCache, QueryClient, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, ApiError } from './api'
import type { Me, Ref } from './types'

/**
 * Convenção de chaves: o primeiro item é o recurso (`['customers', params]`).
 * Os dados do CRM são muito interligados (mover uma oportunidade afeta painel,
 * cliente, histórico...), então toda mutação bem-sucedida invalida tudo.
 * Só o que está na tela é buscado de novo.
 */
export const queryClient: QueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400),
    },
  },
  mutationCache: new MutationCache({
    onSuccess: () => queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'me' }),
    onError: (error, _variables, _context, mutation) => {
      // Formulários mostram o erro no próprio campo e marcam `meta.silent`.
      if (!mutation.meta?.silent) toast.error(error.message)
    },
  }),
})

export function useMe() {
  return useQuery({ queryKey: ['me'], queryFn: () => api.get<Me>('/auth/me'), staleTime: 5 * 60_000 })
}

/** Situação da instalação e versão da logo da empresa, disponíveis antes do login. */
export function useSetup(enabled = true) {
  return useQuery({
    queryKey: ['setup'],
    queryFn: () => api.get<{ needsSetup: boolean; logoVersion: string | null }>('/setup'),
    enabled,
  })
}

export function useUserOptions() {
  return useQuery({
    queryKey: ['users', 'options'],
    queryFn: () => api.get<Ref[]>('/users/options'),
    staleTime: 5 * 60_000,
  })
}

/** Admin ou responsável pelo registro podem excluir. */
export function useCanDelete(ownerId?: string | null) {
  const { data: me } = useMe()
  return !!me && (me.role === 'Admin' || me.id === ownerId)
}
