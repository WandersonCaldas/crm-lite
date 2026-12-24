import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { useConfirm } from '@/components/confirm'
import {
  applyServerErrors,
  CustomerField,
  FormSheet,
  OwnerField,
  SelectField,
  TextareaField,
  TextField,
} from '@/components/form'
import { Button } from '@/components/ui/button'
import { OpportunityField } from '@/features/pipeline/opportunity-field'
import { api } from '@/lib/api'
import { fromDateTimeInput, toDateTimeInput } from '@/lib/format'
import { priorityLabel, toOptions } from '@/lib/labels'
import { useCanDelete, useMe } from '@/lib/query'
import type { Priority, Ref, Task } from '@/lib/types'

type Values = {
  title: string
  dueDate: string
  remindAt: string
  priority: Priority
  customerId: Ref | null
  leadId: string | null
  opportunityId: string | null
  ownerId: string | null
  description: string
}
const fields = [
  'title',
  'dueDate',
  'remindAt',
  'priority',
  'customerId',
  'leadId',
  'opportunityId',
  'ownerId',
  'description',
] as const

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  task?: Task
  defaults?: { customer?: Ref; lead?: Ref; opportunity?: Ref }
}

export function TaskForm(props: Props) {
  return props.open ? <OpenForm key={props.task?.id} {...props} /> : null
}

function OpenForm({ open, onOpenChange, task, defaults }: Props) {
  const { data: me } = useMe()
  const canDelete = useCanDelete(task?.owner?.id)
  const [confirm, dialog] = useConfirm()
  const [error, setError] = useState<string | null>(null)
  const lead = task ? task.lead : defaults?.lead
  const opportunity = task ? task.opportunity : defaults?.opportunity
  const { control, handleSubmit, setError: setFieldError, setValue } = useForm<Values>({
    defaultValues: {
      title: task?.title ?? '',
      dueDate: task?.dueDate ?? '',
      remindAt: task?.remindAt ? toDateTimeInput(new Date(task.remindAt)) : '',
      priority: task?.priority ?? 'Normal',
      customerId: (task ? task.customer : defaults?.customer) ?? null,
      leadId: lead?.id ?? null,
      opportunityId: opportunity?.id ?? null,
      ownerId: task?.owner?.id ?? me?.id ?? null,
      description: task?.description ?? '',
    },
  })
  const customer = useWatch({ control, name: 'customerId' })
  const opportunityId = useWatch({ control, name: 'opportunityId' })

  const save = useMutation({
    mutationFn: (values: Values) => {
      const body = {
        ...values,
        title: values.title.trim(),
        dueDate: values.dueDate || null,
        remindAt: values.remindAt ? fromDateTimeInput(values.remindAt) : null,
        customerId: values.customerId?.id ?? null,
        description: values.description.trim() || null,
      }
      return task ? api.put<Task>(`/tasks/${task.id}`, body) : api.post<Task>('/tasks', body)
    },
    meta: { silent: true },
    onSuccess: () => {
      toast.success('Tarefa salva.')
      onOpenChange(false)
    },
    onError: (failure) => setError(applyServerErrors(failure, setFieldError, fields)),
  })
  const remove = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/tasks/${id}`)
      // Fecha antes da invalidação global para não buscar de novo o que foi excluído.
      onOpenChange(false)
    },
    onSuccess: () => toast.success('Tarefa excluída.'),
  })

  return (
    <>
      <FormSheet
        open={open}
        onOpenChange={onOpenChange}
        title={task ? 'Editar tarefa' : 'Nova tarefa'}
        submitLabel="Salvar tarefa"
        busy={save.isPending}
        error={error}
        onSubmit={handleSubmit((values) => {
          setError(null)
          save.mutate(values)
        })}
        footer={
          task &&
          canDelete && (
            <Button
              type="button"
              variant="ghost"
              className="text-danger"
              onClick={() =>
                confirm({ title: 'Excluir esta tarefa?', onConfirm: () => remove.mutateAsync(task.id) })
              }
            >
              Excluir
            </Button>
          )
        }
      >
        <TextField
          control={control}
          name="title"
          label="Título"
          placeholder="O que precisa ser feito"
          maxLength={160}
          required
        />
        <TextField control={control} name="dueDate" type="date" label="Prazo" className="half" />
        <TextField
          control={control}
          name="remindAt"
          type="datetime-local"
          label="Lembrete"
          className="half"
        />
        <SelectField
          control={control}
          name="priority"
          label="Prioridade"
          className="half"
          required
          options={toOptions(priorityLabel)}
        />
        <OwnerField control={control} name="ownerId" className="half" />
        {lead ? (
          <SelectField
            control={control}
            name="leadId"
            label="Lead"
            options={[{ value: lead.id, label: lead.name }]}
          />
        ) : (
          <>
            <CustomerField
              control={control}
              name="customerId"
              rules={{ onChange: () => setValue('opportunityId', null) }}
            />
            <OpportunityField
              control={control}
              name="opportunityId"
              customerId={customer?.id}
              current={opportunity?.id === opportunityId ? opportunity : null}
            />
          </>
        )}
        <TextareaField control={control} name="description" label="Descrição" rows={4} maxLength={4000} />
      </FormSheet>
      {dialog}
    </>
  )
}
