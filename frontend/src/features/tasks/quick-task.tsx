import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { toDateInput } from '@/lib/format'
import type { Task } from '@/lib/types'

/** Criação em uma linha: título, prazo e Enter. O restante fica no formulário completo. */
export function QuickTask({ ownerId }: { ownerId?: string }) {
  const { register, handleSubmit, reset, setFocus } = useForm({
    defaultValues: { title: '', dueDate: toDateInput(new Date()) },
  })
  const create = useMutation({
    mutationFn: ({ title, dueDate }: { title: string; dueDate: string }) =>
      api.post<Task>('/tasks', {
        title: title.trim(),
        dueDate: dueDate || null,
        priority: 'Normal',
        ownerId,
      }),
    onSuccess: (_task, { dueDate }) => {
      toast.success('Tarefa criada.')
      reset({ title: '', dueDate })
      setFocus('title')
    },
  })
  return (
    <form
      className="flex flex-wrap items-center gap-2 border-b px-4 focus-within:bg-brand-soft/50 py-3 sm:flex-nowrap"
      onSubmit={handleSubmit((values) => {
        if (values.title.trim() && !create.isPending) create.mutate(values)
      })}
    >
      <Input
        {...register('title')}
        aria-label="Título da nova tarefa"
        placeholder="O que precisa ser feito?"
        maxLength={160}
        autoComplete="off"
        className="h-12 basis-full border-0 bg-transparent px-0 text-xl shadow-none focus-visible:ring-0 sm:h-12 sm:basis-auto md:text-xl dark:bg-transparent"
      />
      <Input
        {...register('dueDate')}
        type="date"
        aria-label="Prazo da nova tarefa"
        className="min-w-0 flex-1 sm:w-40 sm:flex-none"
      />
      <Button type="submit" className="px-5" disabled={create.isPending}>
        Adicionar
      </Button>
    </form>
  )
}
