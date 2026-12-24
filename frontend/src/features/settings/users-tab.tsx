import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { KeyRound, Pencil, Plus } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { applyServerErrors, FormSheet, SelectField, TextField } from '@/components/form'
import { Avatar, ListSkeleton, LoadError, Panel } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { passwordRules } from '@/features/auth/password'
import { api } from '@/lib/api'
import { ago, phone } from '@/lib/format'
import { roleLabel, toOptions } from '@/lib/labels'
import { queryClient } from '@/lib/query'
import type { Me, Role, User } from '@/lib/types'
import { cn } from '@/lib/utils'

type Editing = { kind: 'user'; user?: User } | { kind: 'password'; user: User }

export function UsersTab({ me }: { me: Me }) {
  const [editing, setEditing] = useState<Editing | null>(null)
  const query = useQuery({ queryKey: ['users'], queryFn: () => api.get<User[]>('/users') })
  return (
    <>
      <Panel
        title="Usuários"
        action={
          <Button onClick={() => setEditing({ kind: 'user' })}>
            <Plus /> Adicionar usuário
          </Button>
        }
      >
        {query.isError ? (
          <LoadError error={query.error} retry={() => query.refetch()} />
        ) : !query.data ? (
          <ListSkeleton />
        ) : (
          <ul className="divide-y">
            {query.data.map((user) => (
              <li key={user.id} className="flex items-center gap-3 px-4 py-3">
                <Avatar name={user.name} className={cn('size-9 max-sm:hidden', !user.isActive && 'opacity-50')} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {user.name}
                    {user.id === me.id && <span className="font-normal text-muted-foreground"> (você)</span>}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                  <p className="text-sm text-muted-foreground">
                    {user.isActive ? roleLabel[user.role] : 'Desativado'},{' '}
                    {user.lastLoginAt ? `último acesso ${ago(user.lastLoginAt)}` : 'nunca entrou'}
                  </p>
                </div>
                {user.id !== me.id && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Definir nova senha para ${user.name}`}
                    title="Definir nova senha"
                    onClick={() => setEditing({ kind: 'password', user })}
                  >
                    <KeyRound />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Editar ${user.name}`}
                  title="Editar"
                  onClick={() => setEditing({ kind: 'user', user })}
                >
                  <Pencil />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {editing?.kind === 'user' && <UserForm user={editing.user} onClose={() => setEditing(null)} />}
      {editing?.kind === 'password' && <ResetForm user={editing.user} onClose={() => setEditing(null)} />}
    </>
  )
}

type Values = { name: string; email: string; phone: string; role: Role; isActive: boolean; password: string }

function UserForm({ user, onClose }: { user?: User; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null)
  const form = useForm<Values>({
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      phone: phone(user?.phone ?? null),
      role: user?.role ?? 'Seller',
      isActive: user?.isActive ?? true,
      password: '',
    },
  })
  const save = useMutation({
    meta: { silent: true },
    mutationFn: ({ password, isActive, ...values }: Values) =>
      user
        ? api.put<User>(`/users/${user.id}`, { ...values, isActive })
        : api.post<User>('/users', { ...values, password }),
    onMutate: () => setError(null),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['me'] })
      toast.success(user ? 'Usuário salvo.' : 'Usuário criado. Envie a senha por um canal seguro.')
      onClose()
    },
    onError: (cause) =>
      setError(applyServerErrors(cause, form.setError, ['name', 'email', 'phone', 'role', 'password'])),
  })
  const { control } = form
  return (
    <FormSheet
      open
      onOpenChange={onClose}
      title={user ? 'Editar usuário' : 'Adicionar usuário'}
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
      submitLabel="Salvar usuário"
      busy={save.isPending}
      error={error}
    >
      <TextField control={control} name="name" label="Nome" autoComplete="off" required />
      <TextField control={control} name="email" label="E-mail" type="email" autoComplete="off" required />
      <TextField control={control} name="phone" label="Telefone" type="tel" mask="phone" className="half" />
      <SelectField
        control={control}
        name="role"
        label="Perfil"
        className="half"
        options={toOptions(roleLabel)}
        required
      />
      <p className="text-sm text-muted-foreground">
        Vendedores usam todo o CRM. Administradores também gerenciam equipe, empresa e etapas do funil.
      </p>
      {user ? (
        <Controller
          control={control}
          name="isActive"
          render={({ field }) => (
            <label className="flex min-h-11 items-center justify-between gap-4 border-t pt-4">
              <span>
                <span className="font-semibold">Acesso ativo</span>
                <span className="block text-sm text-muted-foreground">
                  Ao desativar, a pessoa é desconectada e o histórico dela continua no CRM.
                </span>
              </span>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </label>
          )}
        />
      ) : (
        <TextField
          control={control}
          name="password"
          label="Senha inicial"
          type="password"
          autoComplete="new-password"
          hint="Pelo menos 10 caracteres. A pessoa pode trocar depois."
          rules={passwordRules}
          required
        />
      )}
    </FormSheet>
  )
}

function ResetForm({ user, onClose }: { user: User; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null)
  const form = useForm({ defaultValues: { newPassword: '' } })
  const save = useMutation({
    meta: { silent: true },
    mutationFn: (values: { newPassword: string }) => api.post(`/users/${user.id}/password`, values),
    onMutate: () => setError(null),
    onSuccess: () => {
      toast.success('Senha definida.')
      onClose()
    },
    onError: (cause) => setError(applyServerErrors(cause, form.setError, ['newPassword'])),
  })
  return (
    <FormSheet
      open
      onOpenChange={onClose}
      title="Definir nova senha"
      description={`A sessão de ${user.name} será encerrada em todos os aparelhos.`}
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
      submitLabel="Definir senha"
      busy={save.isPending}
      error={error}
    >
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
    </FormSheet>
  )
}
