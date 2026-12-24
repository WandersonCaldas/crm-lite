import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate } from 'react-router'
import { applyServerErrors, TextField } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { api } from '@/lib/api'
import { queryClient } from '@/lib/query'
import type { Me } from '@/lib/types'
import { AuthLayout, FormError } from './auth-layout'
import { passwordRules } from './password'

type Values = { companyName: string; name: string; email: string; password: string }
const fields = ['companyName', 'name', 'email', 'password']

export default function SetupPage() {
  const navigate = useNavigate()
  const [loadDemo, setLoadDemo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<Values>({ defaultValues: { companyName: '', name: '', email: '', password: '' } })
  const status = useQuery({
    queryKey: ['setup'],
    queryFn: () => api.get<{ needsSetup: boolean }>('/setup'),
  })
  const setup = useMutation({
    meta: { silent: true },
    mutationFn: (values: Values) => api.post<Me>('/setup', { ...values, loadDemo }),
    onMutate: () => setError(null),
    onSuccess: (me) => {
      queryClient.clear()
      queryClient.setQueryData(['me'], me)
      navigate('/app', { replace: true })
    },
    onError: (cause) => setError(applyServerErrors(cause, form.setError, fields)),
  })

  if (status.data && !status.data.needsSetup && !setup.isPending && !setup.isSuccess)
    return <Navigate to="/login" replace />
  const { control } = form
  return (
    <AuthLayout
      title="Primeiro acesso"
      text="Informe sua empresa e crie a conta de administrador. A equipe pode ser cadastrada depois."
    >
      <form noValidate className="grid gap-4" onSubmit={form.handleSubmit((values) => setup.mutate(values))}>
        <TextField control={control} name="companyName" label="Nome da empresa" autoComplete="organization" autoFocus required />
        <TextField control={control} name="name" label="Seu nome" autoComplete="name" required />
        <TextField control={control} name="email" label="E-mail" type="email" autoComplete="username" required />
        <TextField
          control={control}
          name="password"
          label="Senha"
          type="password"
          autoComplete="new-password"
          hint="Pelo menos 10 caracteres."
          rules={passwordRules}
          required
        />
        <label className="flex items-start gap-2.5 py-1">
          <Checkbox className="mt-0.5" checked={loadDemo} onCheckedChange={(value) => setLoadDemo(value === true)} />
          <span>
            Carregar dados de demonstração
            <span className="block text-sm text-muted-foreground">
              Clientes, vendas e agenda fictícios para conhecer o sistema. Para uso real, deixe desmarcado.
            </span>
          </span>
        </label>
        <FormError>{error}</FormError>
        <Button type="submit" disabled={setup.isPending} className="h-12 text-base sm:h-11">
          {setup.isPending ? 'Preparando...' : 'Criar conta e começar'}
        </Button>
      </form>
    </AuthLayout>
  )
}
