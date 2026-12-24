import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { TextField } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { api } from '@/lib/api'
import { queryClient } from '@/lib/query'
import type { Me } from '@/lib/types'
import { AuthLayout, FormError } from './auth-layout'

type Values = { email: string; password: string }

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/app'
  const [remember, setRemember] = useState(false)
  const { control, handleSubmit } = useForm<Values>({ defaultValues: { email: '', password: '' } })
  const setup = useQuery({
    queryKey: ['setup'],
    queryFn: () => api.get<{ needsSetup: boolean }>('/setup'),
  })
  const login = useMutation({
    meta: { silent: true },
    mutationFn: (values: Values) => api.post<Me>('/auth/login', { ...values, remember }),
    onSuccess: (me) => {
      queryClient.clear()
      queryClient.setQueryData(['me'], me)
      navigate(from, { replace: true })
    },
  })

  if (setup.data?.needsSetup) return <Navigate to="/primeiro-acesso" replace />
  return (
    <AuthLayout title="Entrar">
      <form noValidate className="grid gap-4" onSubmit={handleSubmit((values) => login.mutate(values))}>
        <TextField control={control} name="email" label="E-mail" type="email" autoComplete="username" autoFocus required />
        <TextField
          control={control}
          name="password"
          label="Senha"
          type="password"
          autoComplete="current-password"
          required
        />
        <label className="flex min-h-11 items-center gap-2.5">
          <Checkbox checked={remember} onCheckedChange={(value) => setRemember(value === true)} />
          Manter conectado neste aparelho
        </label>
        <FormError>{login.error?.message}</FormError>
        <Button type="submit" disabled={login.isPending} className="h-12 text-base sm:h-11">
          {login.isPending ? 'Entrando...' : 'Entrar'}
        </Button>
        <p className="text-sm text-muted-foreground">
          Esqueceu a senha? Peça ao administrador para definir uma nova em Configurações.
        </p>
      </form>
    </AuthLayout>
  )
}
