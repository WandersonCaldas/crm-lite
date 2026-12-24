import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ChevronDown } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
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
      <div>
        <Textarea
          aria-label="Descrição"
          aria-invalid={!!formState.errors.content}
          placeholder={placeholder[type]}
          maxLength={4000}
          className="min-h-18 resize-none rounded-none border-0 bg-transparent p-0 text-lg leading-snug shadow-none focus-visible:ring-0 md:text-xl dark:bg-transparent"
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

      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <fieldset className="max-sm:w-full">
          <legend className="sr-only">Tipo de registro</legend>
          <div className="flex">
            {types.map((option) => (
              <label
                key={option}
                className="flex h-11 flex-auto cursor-pointer items-center justify-center rounded-sm px-1.5 text-sm font-semibold text-muted-foreground transition-colors [font-stretch:85%] hover:text-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:ring-[3px] has-focus-visible:ring-ring sm:h-9 sm:px-2.5 sm:[font-stretch:100%]"
              >
                <input type="radio" value={option} className="sr-only" {...register('type')} />
                {interactionTypeLabel[option]}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-1 flex-wrap items-end justify-end gap-2">
          {pickingDate ? (
            <div className="mr-auto flex items-end gap-1 sm:mr-0">
              <Input
                type="datetime-local"
                aria-label="Quando aconteceu"
                aria-invalid={!!formState.errors.occurredAt}
                className="w-auto"
                {...register('occurredAt', { required: true })}
              />
              {!interaction && (
                <Button type="button" variant="ghost" onClick={clearDate}>
                  Agora
                </Button>
              )}
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              className="px-2 text-muted-foreground max-sm:mr-auto"
              onClick={pickDate}
            >
              Foi agora
              <ChevronDown aria-hidden />
              <span className="sr-only">, mudar data e hora</span>
            </Button>
          )}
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
