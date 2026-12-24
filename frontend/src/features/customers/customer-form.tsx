import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { applyServerErrors, FormSheet, OwnerField, SelectField, TextareaField, TextField } from '@/components/form'
import { api } from '@/lib/api'
import { document as formatDocument, phone as formatPhone } from '@/lib/format'
import { states } from '@/lib/labels'
import { useMe } from '@/lib/query'
import type { Customer, CustomerDetail, CustomerType } from '@/lib/types'
import { SwitchField } from './switch-field'

type Values = {
  type: CustomerType
  name: string
  tradeName: string
  document: string
  segment: string
  phone: string
  email: string
  address: string
  city: string
  state: string | null
  ownerId: string
  notes: string
  isActive: boolean
}

const typeOptions: { value: CustomerType; label: string }[] = [
  { value: 'Company', label: 'Empresa (PJ)' },
  { value: 'Person', label: 'Pessoa física' },
]

function toValues(customer: Customer | undefined, userId: string): Values {
  const type = customer?.type ?? 'Company'
  return {
    type,
    name: customer?.name ?? '',
    tradeName: customer?.tradeName ?? '',
    document: formatDocument(customer?.document ?? null, type),
    segment: customer?.segment ?? '',
    phone: formatPhone(customer?.phone ?? null),
    email: customer?.email ?? '',
    address: customer?.address ?? '',
    city: customer?.city ?? '',
    state: customer?.state ?? null,
    ownerId: customer?.owner?.id ?? userId,
    notes: customer?.notes ?? '',
    isActive: customer?.isActive ?? true,
  }
}

/** Renderize só enquanto aberto, para o formulário recomeçar a cada abertura. */
export function CustomerForm({
  customer,
  onOpenChange,
  onSaved,
}: {
  customer?: Customer
  onOpenChange: (open: boolean) => void
  onSaved?: (customer: CustomerDetail) => void
}) {
  const { data: me } = useMe()
  const defaults = toValues(customer, me?.id ?? '')
  const { control, handleSubmit, setError } = useForm<Values>({ defaultValues: defaults })
  const [formError, setFormError] = useState<string | null>(null)
  const type = useWatch({ control, name: 'type' })
  const company = type === 'Company'

  const save = useMutation({
    meta: { silent: true },
    mutationFn: (values: Values) => {
      const body = {
        ...values,
        tradeName: values.type === 'Company' ? values.tradeName : null,
        document: formatDocument(values.document, values.type),
      }
      return customer
        ? api.put<CustomerDetail>(`/customers/${customer.id}`, body)
        : api.post<CustomerDetail>('/customers', body)
    },
    onSuccess: (saved) => {
      toast.success('Cliente salvo.')
      onOpenChange(false)
      onSaved?.(saved)
    },
    onError: (error) => setFormError(applyServerErrors(error, setError, Object.keys(defaults))),
  })

  return (
    <FormSheet
      open
      onOpenChange={onOpenChange}
      title={customer ? 'Editar cliente' : 'Novo cliente'}
      submitLabel="Salvar cliente"
      busy={save.isPending}
      error={formError}
      onSubmit={handleSubmit((values) => {
        setFormError(null)
        save.mutate(values)
      })}
    >
      <SelectField control={control} name="type" label="Tipo" required className="half" options={typeOptions} />
      <TextField
        control={control}
        name="document"
        label={company ? 'CNPJ' : 'CPF'}
        className="half"
        mask={type}
        inputMode={company ? 'text' : 'numeric'}
        autoComplete="off"
      />
      <TextField
        control={control}
        name="name"
        label={company ? 'Razão social' : 'Nome completo'}
        required
        maxLength={160}
        autoComplete="off"
      />
      {company && (
        <TextField control={control} name="tradeName" label="Nome fantasia" maxLength={160} autoComplete="off" />
      )}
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
      <TextField control={control} name="segment" label="Segmento" className="half" maxLength={100} />
      <OwnerField control={control} name="ownerId" className="half" />
      <TextField control={control} name="address" label="Endereço" maxLength={250} autoComplete="off" />
      <TextField
        control={control}
        name="city"
        label="Cidade"
        className="half"
        maxLength={100}
        autoComplete="off"
      />
      <SelectField
        control={control}
        name="state"
        label="UF"
        className="half"
        options={states.map((state) => ({ value: state, label: state }))}
      />
      <TextareaField control={control} name="notes" label="Observações" rows={4} maxLength={4000} />
      <SwitchField
        control={control}
        name="isActive"
        label="Cliente ativo"
        hint="Desative quem não compra mais. O histórico continua guardado."
      />
    </FormSheet>
  )
}
