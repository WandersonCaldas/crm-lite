import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import type { Opportunity, StageKind } from '@/lib/types'
import { announceSale } from './sale-toast'

export type Move = {
  id: string
  stageId: string
  index: number
  lostReason: string | null
  /** Presente quando a mudança de etapa fecha o negócio. */
  closing?: Exclude<StageKind, 'Open'>
  /** Aviso ao salvar, para quem moveu pelo menu e não viu o cartão andar. */
  notice?: string
}
const mutationKey = ['move-opportunity']

/** Movimentos vão um de cada vez: a posição de um depende do resultado do anterior. */
export function useMoveOpportunity(onIdle?: () => void) {
  const client = useQueryClient()
  const move = useMutation({
    mutationKey,
    scope: { id: 'move-opportunity' },
    mutationFn: ({ id, stageId, index, lostReason }: Move) =>
      api.post<Opportunity>(`/opportunities/${id}/move`, { stageId, index, lostReason }),
    onSuccess: (saved, { closing, notice }) => {
      if (closing === 'Won') announceSale(saved)
      if (closing === 'Lost') toast('Oportunidade marcada como perdida.')
      if (!closing && notice) toast.success(notice)
    },
    onError: () => client.invalidateQueries({ queryKey: ['opportunities'] }),
    onSettled: () => {
      if (client.isMutating({ mutationKey }) === 1) onIdle?.()
    },
  })
  const isMoving = () => client.isMutating({ mutationKey }) > 0
  return { move, isMoving }
}
