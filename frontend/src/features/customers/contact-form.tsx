import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { applyServerErrors, FormSheet, TextField } from '@/components/form'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { phone as formatPhone } from '@/lib/format'
import type { Contact } from '@/lib/types'
import { SwitchField } from './switch-field'

type Values = { name: string; position: string; phone: string; email: string; isPrimary: boolean }

/** Renderize só enquanto aberto, para o formulário recomeçar a cada abertura. */
export function ContactForm({
  customerId,
  contact,
  suggestPrimary = false,
  onOpenChange,
  onDelete,
}: {
  customerId: string
  contact?: Contact
  suggestPrimary?: boolean
  onOpenChange: (open: boolean) => void
  onDelete?: () => void
}) {
  const { control, handleSubmit, setError } = useForm<Values>({
    defaultValues: {
      name: contact?.name ?? '',
      position: contact?.position ?? '',
      phone: formatPhone(contact?.phone ?? null),
      email: contact?.email ?? '',
      isPrimary: contact?.isPrimary ?? suggestPrimary,
    },
  })
  const [formError, setFormError] = useState<string | null>(null)
  const save = useMutation({
    meta: { silent: true },
    mutationFn: (values: Values) =>
      contact
        ? api.put<Contact>(`/contacts/${contact.id}`, values)
        : api.post<Contact>(`/customers/${customerId}/contacts`, values),
    onSuccess: () => {
      toast.success('Contato salvo.')
      onOpenChange(false)
    },
    onError: (error) =>
      setFormError(applyServerErrors(error, setError, ['name', 'position', 'phone', 'email', 'isPrimary'])),
  })

  return (
    <FormSheet
      open
      onOpenChange={onOpenChange}
      title={contact ? 'Editar contato' : 'Novo contato'}
      submitLabel="Salvar contato"
      busy={save.isPending}
      error={formError}
      footer={
        onDelete && (
          <Button type="button" variant="ghost" className="text-danger" onClick={onDelete}>
            Excluir
          </Button>
        )
      }
      onSubmit={handleSubmit((values) => {
        setFormError(null)
        save.mutate(values)
      })}
    >
      <TextField control={control} name="name" label="Nome" required maxLength={160} autoComplete="off" />
      <TextField control={control} name="position" label="Cargo" maxLength={100} autoComplete="off" />
      <TextField control={control} name="phone" label="Telefone" type="tel" mask="phone" autoComplete="off" />
      <TextField control={control} name="email" label="E-mail" type="email" autoComplete="off" />
      <SwitchField
        control={control}
        name="isPrimary"
        label="Contato principal"
        hint="É quem aparece primeiro na hora de ligar."
      />
    </FormSheet>
  )
}
