import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { applyServerErrors, SelectField, TextField } from '@/components/form'
import { ListSkeleton, LoadError, Panel } from '@/components/page'
import { Button } from '@/components/ui/button'
import { FormError } from '@/features/auth/auth-layout'
import { api } from '@/lib/api'
import { document, phone } from '@/lib/format'
import { states } from '@/lib/labels'
import { queryClient } from '@/lib/query'
import type { Company } from '@/lib/types'
import { LogoPanel } from './logo-panel'

export function CompanyTab() {
  const query = useQuery({ queryKey: ['company'], queryFn: () => api.get<Company>('/company') })
  if (query.isError) return <LoadError error={query.error} retry={() => query.refetch()} />
  if (!query.data)
    return (
      <Panel>
        <ListSkeleton rows={4} />
      </Panel>
    )
  return (
    <div className="grid max-w-3xl gap-4">
      <LogoPanel />
      <CompanyForm company={query.data} />
    </div>
  )
}

function CompanyForm({ company }: { company: Company }) {
  const [error, setError] = useState<string | null>(null)
  const form = useForm<Company>({
    defaultValues: {
      ...company,
      document: document(company.document, 'Company'),
      phone: phone(company.phone),
    },
  })
  const save = useMutation({
    meta: { silent: true },
    mutationFn: (values: Company) => api.put<Company>('/company', values),
    onMutate: () => setError(null),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['me'] })
      toast.success('Dados da empresa salvos.')
    },
    onError: (cause) => setError(applyServerErrors(cause, form.setError, Object.keys(company))),
  })
  const { control } = form
  return (
    <Panel title="Dados da empresa">
      <form
        noValidate
        className="grid gap-4 p-4 sm:grid-cols-6 sm:p-5"
        onSubmit={form.handleSubmit((values) => save.mutate(values))}
      >
        <TextField control={control} name="name" label="Nome" className="sm:col-span-4" required />
        <TextField control={control} name="document" label="CNPJ" mask="Company" className="sm:col-span-2" />
        <TextField control={control} name="email" label="E-mail" type="email" className="sm:col-span-4" />
        <TextField control={control} name="phone" label="Telefone" type="tel" mask="phone" className="sm:col-span-2" />
        <TextField control={control} name="address" label="Endereço" className="sm:col-span-6" />
        <TextField control={control} name="city" label="Cidade" className="sm:col-span-4" />
        <SelectField
          control={control}
          name="state"
          label="Estado"
          className="sm:col-span-2"
          options={states.map((state) => ({ value: state, label: state }))}
        />
        <div className="sm:col-span-6">
          <FormError>{error}</FormError>
          <Button type="submit" disabled={save.isPending}>
            Salvar empresa
          </Button>
        </div>
      </form>
    </Panel>
  )
}
