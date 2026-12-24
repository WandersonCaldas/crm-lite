import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import {
  applyServerErrors,
  FormSheet,
  MoneyField,
  OwnerField,
  SelectField,
  TextareaField,
  TextField,
} from '@/components/form'
import { api } from '@/lib/api'
import { phone as formatPhone } from '@/lib/format'
import { leadStatusLabel, sourceLabel, toOptions } from '@/lib/labels'
import { useMe } from '@/lib/query'
import type { Lead, LeadSource, LeadStatus } from '@/lib/types'
import { editableStatuses } from './use-lead-status'

type Values = {
  name: string
  company: string
  phone: string
  email: string
  source: LeadSource | ''
  estimatedValue: number | null
  status: LeadStatus
  ownerId: string
  notes: string
}

/** Renderize só enquanto aberto, para o formulário recomeçar a cada abertura. */
export function LeadForm({
  lead,
  onOpenChange,
  onSaved,
}: {
  lead?: Lead
  onOpenChange: (open: boolean) => void
  onSaved?: (lead: Lead) => void
}) {
  const { data: me } = useMe()
  const defaults: Values = {
    name: lead?.name ?? '',
    company: lead?.company ?? '',
    phone: formatPhone(lead?.phone ?? null),
    email: lead?.email ?? '',
    source: lead?.source ?? '',
    estimatedValue: lead?.estimatedValue ?? null,
    status: lead?.status ?? 'New',
    ownerId: lead?.owner?.id ?? me?.id ?? '',
    notes: lead?.notes ?? '',
  }
  const { control, handleSubmit, setError } = useForm<Values>({ defaultValues: defaults })
  const [formError, setFormError] = useState<string | null>(null)
  const save = useMutation({
    meta: { silent: true },
    mutationFn: (values: Values) =>
      lead ? api.put<Lead>(`/leads/${lead.id}`, values) : api.post<Lead>('/leads', values),
    onSuccess: (saved) => {
      toast.success('Lead salvo.')
      onOpenChange(false)
      onSaved?.(saved)
    },
    onError: (error) => setFormError(applyServerErrors(error, setError, Object.keys(defaults))),
  })

  return (
    <FormSheet
      open
      onOpenChange={onOpenChange}
      title={lead ? 'Editar lead' : 'Novo lead'}
      submitLabel="Salvar lead"
      busy={save.isPending}
      error={formError}
      onSubmit={handleSubmit((values) => {
        setFormError(null)
        save.mutate(values)
      })}
    >
      <TextField control={control} name="name" label="Nome" required maxLength={160} autoComplete="off" />
      <TextField control={control} name="company" label="Empresa" maxLength={160} autoComplete="off" />
      <TextField
        control={control}
        name="phone"
        label="Telefone"
        className="half"
        type="tel"
        mask="phone"
        autoComplete="off"
      />
      <TextField control={control} name="email" label="E-mail" className="half" type="email" autoComplete="off" />
      <SelectField
        control={control}
        name="source"
        label="Origem"
        required
        className="half"
        options={toOptions(sourceLabel)}
      />
      <MoneyField control={control} name="estimatedValue" label="Valor estimado" className="half" />
      {lead?.status !== 'Converted' && (
        <SelectField
          control={control}
          name="status"
          label="Situação"
          required
          className="half"
          options={editableStatuses.map((status) => ({ value: status, label: leadStatusLabel[status] }))}
        />
      )}
      <OwnerField control={control} name="ownerId" className="half" />
      <TextareaField control={control} name="notes" label="Observações" rows={4} maxLength={4000} />
    </FormSheet>
  )
}
