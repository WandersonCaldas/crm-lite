import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { leadStatusLabel } from '@/lib/labels'
import type { Lead, LeadStatus } from '@/lib/types'

/** `Converted` fica de fora: só a conversão em cliente chega lá. */
export type EditableStatus = Exclude<LeadStatus, 'Converted'>
export const editableStatuses: EditableStatus[] = ['New', 'Contacted', 'Qualified', 'Discarded']

/** Troca só a situação. `status` já reflete a escolha enquanto a API responde. */
export function useLeadStatus(lead: Lead) {
  const mutation = useMutation({
    mutationFn: (status: EditableStatus) => {
      const { name, company, email, phone, source, estimatedValue, notes, owner } = lead
      return api.put<Lead>(`/leads/${lead.id}`, {
        name,
        company,
        email,
        phone,
        source,
        estimatedValue,
        notes,
        ownerId: owner?.id,
        status,
      })
    },
    onSuccess: (_, status) => toast.success(`${lead.name}: ${leadStatusLabel[status].toLowerCase()}.`),
  })
  return {
    status: mutation.isPending ? mutation.variables : lead.status,
    change: mutation.mutate,
    busy: mutation.isPending,
  }
}
