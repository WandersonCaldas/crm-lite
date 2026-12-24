import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import {
  applyServerErrors,
  CustomerField,
  FormSheet,
  MoneyField,
  OwnerField,
  SelectField,
  TextareaField,
  TextField,
} from '@/components/form'
import { Tag } from '@/components/page'
import { api } from '@/lib/api'
import { sourceLabel, toOptions } from '@/lib/labels'
import { useMe } from '@/lib/query'
import type { CustomerDetail, LeadSource, Opportunity, Ref, Stage } from '@/lib/types'
import { useStages } from './stages'

type Values = {
  title: string
  customerId: Ref | null
  contactId: string | null
  stageId: string | null
  value: number | null
  expectedCloseDate: string
  source: LeadSource | null
  ownerId: string | null
  notes: string
  lostReason: string
}
const fields = [
  'title',
  'customerId',
  'contactId',
  'stageId',
  'value',
  'expectedCloseDate',
  'source',
  'ownerId',
  'notes',
  'lostReason',
] as const

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  opportunity?: Opportunity
  defaults?: { customer?: Ref; stageId?: string }
  onSaved?: (opportunity: Opportunity) => void
}

export function OpportunityForm(props: Props) {
  const stages = useStages(props.open)
  if (!props.open || stages.isPending) return null
  return <OpenForm key={props.opportunity?.id} stages={stages.data ?? []} {...props} />
}

function OpenForm({
  open,
  onOpenChange,
  opportunity,
  defaults,
  onSaved,
  stages,
}: Props & { stages: Stage[] }) {
  const { data: me } = useMe()
  const [error, setError] = useState<string | null>(null)
  const { control, handleSubmit, setError: setFieldError, setValue } = useForm<Values>({
    defaultValues: {
      title: opportunity?.title ?? '',
      customerId: opportunity?.customer ?? defaults?.customer ?? null,
      contactId: opportunity?.contact?.id ?? null,
      stageId: opportunity?.stage.id ?? defaults?.stageId ?? stages[0]?.id ?? null,
      value: opportunity?.value ?? null,
      expectedCloseDate: opportunity?.expectedCloseDate ?? '',
      source: opportunity?.source ?? null,
      ownerId: opportunity?.owner?.id ?? me?.id ?? null,
      notes: opportunity?.notes ?? '',
      lostReason: opportunity?.lostReason ?? '',
    },
  })
  const customer = useWatch({ control, name: 'customerId' })
  const stageId = useWatch({ control, name: 'stageId' })
  const lost = stages.find((stage) => stage.id === stageId)?.kind === 'Lost'

  const { data: customerDetail } = useQuery({
    queryKey: ['customers', customer?.id],
    queryFn: () => api.get<CustomerDetail>(`/customers/${customer?.id}`),
    enabled: !!customer,
  })
  const contacts = (customerDetail?.contacts ?? []).map(({ id, name, position }) => ({
    value: id,
    label: position ? `${name}, ${position}` : name,
  }))

  const save = useMutation({
    mutationFn: (values: Values) => {
      const body = {
        ...values,
        title: values.title.trim(),
        customerId: values.customerId?.id ?? null,
        value: values.value ?? 0,
        expectedCloseDate: values.expectedCloseDate || null,
        notes: values.notes.trim() || null,
        lostReason: lost ? values.lostReason.trim() : null,
      }
      return opportunity
        ? api.put<Opportunity>(`/opportunities/${opportunity.id}`, body)
        : api.post<Opportunity>('/opportunities', body)
    },
    meta: { silent: true },
    onSuccess: (saved) => {
      toast.success('Oportunidade salva.')
      onOpenChange(false)
      onSaved?.(saved)
    },
    onError: (failure) => setError(applyServerErrors(failure, setFieldError, fields)),
  })

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={opportunity ? 'Editar oportunidade' : 'Nova oportunidade'}
      submitLabel="Salvar oportunidade"
      busy={save.isPending}
      error={error}
      onSubmit={handleSubmit((values) => {
        setError(null)
        save.mutate(values)
      })}
    >
      <TextField
        control={control}
        name="title"
        label="Título"
        placeholder="O que está sendo vendido"
        maxLength={160}
        required
      />
      <CustomerField
        control={control}
        name="customerId"
        required
        rules={{ onChange: () => setValue('contactId', null) }}
      />
      {contacts.length > 0 && (
        <SelectField control={control} name="contactId" label="Contato" options={contacts} />
      )}
      <MoneyField control={control} name="value" label="Valor" className="half" />
      <TextField
        control={control}
        name="expectedCloseDate"
        type="date"
        label="Previsão de fechamento"
        className="half"
      />
      <SelectField
        control={control}
        name="stageId"
        label="Etapa"
        className="half"
        required
        options={stages.map((stage) => ({
          value: stage.id,
          label: <Tag color={stage.color}>{stage.name}</Tag>,
        }))}
      />
      <SelectField
        control={control}
        name="source"
        label="Origem"
        className="half"
        options={toOptions(sourceLabel)}
      />
      {lost && (
        <TextField control={control} name="lostReason" label="Motivo da perda" maxLength={300} required />
      )}
      <OwnerField control={control} name="ownerId" />
      <TextareaField control={control} name="notes" label="Observações" rows={4} maxLength={4000} />
    </FormSheet>
  )
}
