import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { applyServerErrors, TextField } from '@/components/form'
import { Panel } from '@/components/page'
import { Button } from '@/components/ui/button'
import { FormError } from '@/features/auth/auth-layout'
import { passwordRules } from '@/features/auth/password'
import { api } from '@/lib/api'
import { phone } from '@/lib/format'
import { queryClient } from '@/lib/query'
import type { Me } from '@/lib/types'

export function ProfileTab({ me }: { me: Me }) {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <ProfileForm me={me} />
      <PasswordForm />
    </div>
  )
}

function ProfileForm({ me }: { me: Me }) {
  const [error, setError] = useState<string | null>(null)
  const form = useForm({ defaultValues: { name: me.name, email: me.email, phone: phone(me.phone) } })
  const save = useMutation({
    meta: { silent: true },
    mutationFn: (values: { name: string; email: string; phone: string }) => api.put<Me>('/auth/me', values),
    onMutate: () => setError(null),
    onSuccess: (updated) => {
      queryClient.setQueryData(['me'], updated)
      toast.success('Perfil salvo.')
    },
    onError: (cause) => setError(applyServerErrors(cause, form.setError, ['name', 'email', 'phone'])),
  })
  return (
    <Panel title="Dados pessoais">
      <form noValidate className="grid gap-4 p-4 sm:p-5" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
        <TextField control={form.control} name="name" label="Nome" autoComplete="name" required />
        <TextField control={form.control} name="email" label="E-mail" type="email" autoComplete="email" required />
        <TextField control={form.control} name="phone" label="Telefone" type="tel" mask="phone" />
        <FormError>{error}</FormError>
        <Button type="submit" className="justify-self-start" disabled={save.isPending}>
          Salvar perfil
        </Button>
      </form>
    </Panel>
  )
}

function PasswordForm() {
  const [error, setError] = useState<string | null>(null)
  const form = useForm({ defaultValues: { currentPassword: '', newPassword: '', repeat: '' } })
  const save = useMutation({
    meta: { silent: true },
    mutationFn: ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) =>
      api.post('/auth/password', { currentPassword, newPassword }),
    onMutate: () => setError(null),
    onSuccess: () => {
      form.reset()
      toast.success('Senha alterada. Os outros aparelhos foram desconectados.')
    },
    onError: (cause) => setError(applyServerErrors(cause, form.setError, ['currentPassword', 'newPassword'])),
  })
  return (
    <Panel title="Senha">
      <form noValidate className="grid gap-4 p-4 sm:p-5" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
        <TextField
          control={form.control}
          name="currentPassword"
          label="Senha atual"
          type="password"
          autoComplete="current-password"
          required
        />
        <TextField
          control={form.control}
          name="newPassword"
          label="Nova senha"
          type="password"
          autoComplete="new-password"
          hint="Pelo menos 10 caracteres."
          rules={passwordRules}
          required
        />
        <TextField
          control={form.control}
          name="repeat"
          label="Repita a nova senha"
          type="password"
          autoComplete="new-password"
          rules={{ validate: (value, values) => value === values.newPassword || 'As senhas não são iguais.' }}
          required
        />
        <FormError>{error}</FormError>
        <Button type="submit" className="justify-self-start" disabled={save.isPending}>
          Alterar senha
        </Button>
      </form>
    </Panel>
  )
}
