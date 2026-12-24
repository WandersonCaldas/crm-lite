import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Board, Stage } from '@/lib/types'

export function useStages(enabled = true) {
  return useQuery({ queryKey: ['stages'], queryFn: () => api.get<Stage[]>('/stages'), enabled })
}

export function useBoard() {
  return useQuery({
    queryKey: ['opportunities', 'board'],
    queryFn: () => api.get<Board>('/opportunities/board'),
  })
}
