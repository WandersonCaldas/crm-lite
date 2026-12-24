import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { addHours, addMinutes, startOfHour } from 'date-fns'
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
import { appointmentTypeLabel, toOptions } from '@/lib/labels'
import { useCanDelete, useMe } from '@/lib/query'
import type { Appointment, AppointmentType, Ref } from '@/lib/types'

type Values = {
  type: AppointmentType
  title: string
  startsAt: string
  endsAt: string
  location: string
  customerId: Ref | null
  opportunityId: string | null
  ownerId: string | null
  description: string
}
const fields = [
  'type',
  'title',
  'startsAt',
  'endsAt',
  'location',
  'customerId',
  'opportunityId',
  'ownerId',
  'description',
] as const

const nextHour = () => addHours(startOfHour(new Date()), 1)

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  appointment?: Appointment
  defaults?: { customer?: Ref; opportunity?: Ref; startsAt?: Date }
}

export function AppointmentForm(props: Props) {
  return props.open ? <OpenForm key={props.appointment?.id} {...props} /> : null
}

function OpenForm({ open, onOpenChange, appointment, defaults }: Props) {
  const { data: me } = useMe()
  const canDelete = useCanDelete(appointment?.owner?.id)
  const [confirm, dialog] = useConfirm()
  const [error, setError] = useState<string | null>(null)
  const [initialStart] = useState(() =>
    appointment ? new Date(appointment.startsAt) : (defaults?.startsAt ?? nextHour()),
  )
  const opportunity = appointment ? appointment.opportunity : defaults?.opportunity
  const {
    control,
    handleSubmit,
    getValues,
    setError: setFieldError,
    setValue,
  } = useForm<Values>({
    defaultValues: {
      type: appointment?.type ?? 'Meeting',
      title: appointment?.title ?? '',
      startsAt: toDateTimeInput(initialStart),
      endsAt: toDateTimeInput(appointment ? new Date(appointment.endsAt) : addMinutes(initialStart, 60)),
      location: appointment?.location ?? '',
      customerId: (appointment ? appointment.customer : defaults?.customer) ?? null,
      opportunityId: opportunity?.id ?? null,
      ownerId: appointment?.owner?.id ?? me?.id ?? null,
      description: appointment?.description ?? '',
    },
  })
  const customer = useWatch({ control, name: 'customerId' })
  const opportunityId = useWatch({ control, name: 'opportunityId' })

  const keepEndAfterStart = () => {
    const { startsAt, endsAt } = getValues()
    if (startsAt && endsAt <= startsAt) {
      setValue('endsAt', toDateTimeInput(addMinutes(new Date(startsAt), 60)), { shouldValidate: true })
    }
  }

  const save = useMutation({
    mutationFn: (values: Values) => {
      const body = {
        ...values,
        title: values.title.trim(),
        startsAt: fromDateTimeInput(values.startsAt),
        endsAt: fromDateTimeInput(values.endsAt),
        location: values.location.trim() || null,
        customerId: values.customerId?.id ?? null,
        description: values.description.trim() || null,
      }
      return appointment
        ? api.put<Appointment>(`/appointments/${appointment.id}`, body)
        : api.post<Appointment>('/appointments', body)
    },
    meta: { silent: true },
    onSuccess: () => {
      toast.success('Compromisso salvo.')
      onOpenChange(false)
    },
    onError: (failure) => setError(applyServerErrors(failure, setFieldError, fields)),
  })
  const remove = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/appointments/${id}`)
      // Fecha antes da invalidação global para não buscar de novo o que foi excluído.
      onOpenChange(false)
    },
    onSuccess: () => toast.success('Compromisso excluído.'),
  })

  return (
    <>
      <FormSheet
        open={open}
        onOpenChange={onOpenChange}
        title={appointment ? 'Editar compromisso' : 'Novo compromisso'}
        submitLabel="Salvar compromisso"
        busy={save.isPending}
        error={error}
        onSubmit={handleSubmit((values) => {
          setError(null)
          save.mutate(values)
        })}
        footer={
          appointment &&
          canDelete && (
            <Button
              type="button"
              variant="ghost"
              className="text-danger"
              onClick={() =>
                confirm({
                  title: 'Excluir este compromisso?',
                  onConfirm: () => remove.mutateAsync(appointment.id),
                })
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
          placeholder="Assunto do compromisso"
          maxLength={160}
          required
        />
        <TextField
          control={control}
          name="startsAt"
          type="datetime-local"
          label="Início"
          className="half"
          required
          rules={{ onChange: keepEndAfterStart }}
        />
        <TextField
          control={control}
          name="endsAt"
          type="datetime-local"
          label="Fim"
          className="half"
          required
          rules={{
            validate: (value) =>
              String(value) > getValues('startsAt') || 'O fim precisa ser depois do início.',
          }}
        />
        <SelectField
          control={control}
          name="type"
          label="Tipo"
          className="half"
          required
          options={toOptions(appointmentTypeLabel)}
        />
        <OwnerField control={control} name="ownerId" className="half" />
        <TextField
          control={control}
          name="location"
          label="Local"
          placeholder="Endereço ou link da chamada"
          maxLength={250}
        />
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
        <TextareaField control={control} name="description" label="Descrição" rows={4} maxLength={4000} />
      </FormSheet>
      {dialog}
    </>
  )
}
