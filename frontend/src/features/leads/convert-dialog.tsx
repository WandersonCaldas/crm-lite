import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { applyServerErrors, MoneyField, TextField } from '@/components/form'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { SwitchField } from '@/features/customers/switch-field'
import { api } from '@/lib/api'
import type { Lead } from '@/lib/types'

type Values = { createOpportunity: boolean; title: string; value: number | null; expectedCloseDate: string }

export function ConvertDialog({ lead, onOpenChange }: { lead: Lead; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate()
  const { control, handleSubmit, setError } = useForm<Values>({
    defaultValues: {
      createOpportunity: true,
      title: `Venda para ${lead.company ?? lead.name}`.slice(0, 160),
      value: lead.estimatedValue,
      expectedCloseDate: '',
    },
  })
  const createOpportunity = useWatch({ control, name: 'createOpportunity' })
  const [formError, setFormError] = useState<string | null>(null)

  const convert = useMutation({
    meta: { silent: true },
    mutationFn: (values: Values) =>
      api.post<{ customerId: string; opportunityId: string | null }>(
        `/leads/${lead.id}/convert`,
        values.createOpportunity
          ? { ...values, value: values.value ?? 0, expectedCloseDate: values.expectedCloseDate || null }
          : { createOpportunity: false, title: null, value: 0, expectedCloseDate: null },
      ),
    onSuccess: ({ customerId, opportunityId }) => {
      toast.success('Lead convertido em cliente.')
      navigate(opportunityId ? `/app/oportunidades/${opportunityId}` : `/app/clientes/${customerId}`)
    },
    onError: (error) =>
      setFormError(applyServerErrors(error, setError, ['title', 'value', 'expectedCloseDate'])),
  })

  return (
    <Dialog open onOpenChange={(open) => !convert.isPending && onOpenChange(open)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle className="poster text-2xl">Converter em cliente</DialogTitle>
          <DialogDescription>
            {lead.company
              ? `${lead.company} vira cliente e ${lead.name} fica como contato principal.`
              : `${lead.name} vira cliente.`}{' '}
            O histórico vai junto.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={handleSubmit((values) => {
            setFormError(null)
            convert.mutate(values)
          })}
        >
          <div className="border-y py-2">
            <SwitchField
              control={control}
              name="createOpportunity"
              label="Criar oportunidade no funil"
              hint="Entra na primeira etapa, pronta para negociar."
            />
          </div>
          {createOpportunity && (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                control={control}
                name="title"
                label="Título"
                required
                maxLength={160}
                className="sm:col-span-2"
              />
              <MoneyField control={control} name="value" label="Valor" />
              <TextField
                control={control}
                name="expectedCloseDate"
                label="Previsão de fechamento"
                type="date"
              />
            </div>
          )}
          {formError && (
            <p role="alert" className="text-sm font-medium text-danger">
              {formError}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={convert.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={convert.isPending}>
              {convert.isPending ? 'Convertendo...' : 'Converter em cliente'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
