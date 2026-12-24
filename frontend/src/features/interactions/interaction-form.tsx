import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { Field } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { api } from '@/lib/api'
import { fromDateTimeInput, toDateTimeInput } from '@/lib/format'
import { interactionTypeLabel } from '@/lib/labels'
import type { Interaction, InteractionType } from '@/lib/types'

export type InteractionScope = { customerId?: string; leadId?: string; opportunityId?: string }

type ManualType = Exclude<InteractionType, 'System'>
type Values = { type: ManualType; content: string; occurredAt: string }

const placeholder: Record<ManualType, string> = {
  Note: 'O que vale lembrar?',
  Call: 'O que foi conversado na ligação?',
  WhatsApp: 'O que foi combinado no WhatsApp?',
  Email: 'Qual foi o assunto do e-mail?',
  Meeting: 'O que ficou decidido na reunião?',
}
const types = Object.keys(placeholder) as ManualType[]

/** Registro de contato: cria dentro de `scope` ou edita `interaction`. */
export function InteractionForm({
  scope,
  interaction,
  onDone,
}: {
  scope?: InteractionScope
  interaction?: Interaction
  onDone?: () => void
}) {
  const [pickingDate, setPickingDate] = useState(!!interaction)
  const { register, control, handleSubmit, reset, setValue, setFocus, formState } = useForm<Values>({
    defaultValues: {
      type: interaction && interaction.type !== 'System' ? interaction.type : 'Note',
      content: interaction?.content ?? '',
      occurredAt: interaction ? toDateTimeInput(new Date(interaction.occurredAt)) : '',
    },
  })
  const type = useWatch({ control, name: 'type' })

  const save = useMutation({
    meta: { silent: true },
    mutationFn: ({ occurredAt, ...values }: Values) => {
      const body = {
        ...values,
        occurredAt: occurredAt ? fromDateTimeInput(occurredAt) : new Date().toISOString(),
      }
      return interaction
        ? api.put<Interaction>(`/interactions/${interaction.id}`, body)
        : api.post<Interaction>('/interactions', { ...body, ...scope })
    },
    onSuccess: () => {
      toast.success(interaction ? 'Registro atualizado.' : 'Contato registrado.')
      if (!interaction) {
        reset()
        setPickingDate(false)
      }
      onDone?.()
    },
  })
  const submit = handleSubmit((values) => {
    if (!save.isPending) save.mutate(values)
  })

  const pickDate = () => {
    setValue('occurredAt', toDateTimeInput(new Date()))
    setPickingDate(true)
  }
  const clearDate = () => {
    setValue('occurredAt', '')
    setPickingDate(false)
    setFocus('content')
  }

  return (
    <form noValidate onSubmit={submit} className="grid gap-3">
      <fieldset>
        <legend className="sr-only">Tipo de registro</legend>
        <div className="flex flex-wrap gap-1">
          {types.map((option) => (
            <label
              key={option}
              className="flex h-11 cursor-pointer items-center rounded-sm px-3 text-sm font-semibold text-muted-foreground hover:text-foreground has-checked:bg-brand has-checked:text-brand-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring sm:h-8"
            >
              <input type="radio" value={option} className="sr-only" {...register('type')} />
              {interactionTypeLabel[option]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-1.5">
        <Textarea
          aria-label="Descrição"
          aria-invalid={!!formState.errors.content}
          placeholder={placeholder[type]}
          maxLength={4000}
          className="min-h-20"
          {...register('content', { validate: (value) => !!value.trim() || 'Escreva o que aconteceu.' })}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault()
              void submit()
            }
          }}
        />
        {(formState.errors.content || save.error) && (
          <p role="alert" className="text-sm font-medium text-danger">
            {formState.errors.content?.message ?? save.error?.message}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-2">
        {pickingDate ? (
          <div className="flex items-end gap-1">
            <Field label="Quando" required error={formState.errors.occurredAt?.message}>
              {(aria) => (
                <Input
                  type="datetime-local"
                  className="w-auto"
                  {...aria}
                  {...register('occurredAt', { required: 'Informe a data e a hora.' })}
                />
              )}
            </Field>
            {!interaction && (
              <Button type="button" variant="ghost" onClick={clearDate}>
                Agora
              </Button>
            )}
          </div>
        ) : (
          <Button type="button" variant="ghost" className="-ml-3 text-muted-foreground" onClick={pickDate}>
            Aconteceu antes?
          </Button>
        )}
        <div className="ml-auto flex gap-2">
          {interaction && (
            <Button type="button" variant="ghost" onClick={onDone}>
              Cancelar
            </Button>
          )}
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? 'Salvando...' : interaction ? 'Salvar' : 'Registrar'}
          </Button>
        </div>
      </div>
    </form>
  )
}
