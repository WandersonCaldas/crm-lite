import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import type { Task } from '@/lib/types'

/** Conclui ou reabre uma tarefa; ao concluir, o aviso oferece desfazer. */
export function useToggleTask(id: string) {
  const toggle = useMutation({
    mutationFn: (isDone: boolean) => api.post<Task>(`/tasks/${id}/toggle`, { isDone }),
    onSuccess: (_task, isDone) => {
      if (isDone) {
        toast.success('Tarefa concluída.', {
          action: { label: 'Desfazer', onClick: () => toggle.mutate(false) },
        })
      } else toast.success('Tarefa reaberta.')
    },
  })
  return toggle
}
