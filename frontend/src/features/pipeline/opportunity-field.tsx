import { useQuery } from '@tanstack/react-query'
import type { Control, FieldPath, FieldValues } from 'react-hook-form'
import { SelectField } from '@/components/form'
import { api } from '@/lib/api'
import type { Opportunity, Paged, Ref } from '@/lib/types'

/** Oportunidades do cliente escolhido. O form guarda o id; some quando não há o que escolher. */
export function OpportunityField<T extends FieldValues>({
  control,
  name,
  customerId,
  current,
}: {
  control: Control<T>
  name: FieldPath<T>
  customerId?: string
  /** Vínculo já existente, mostrado antes de a lista carregar. */
  current?: Ref | null
}) {
  const { data } = useQuery({
    queryKey: ['opportunities', { customerId, pageSize: 100 }],
    queryFn: () => api.get<Paged<Opportunity>>('/opportunities', { customerId, pageSize: 100 }),
    enabled: !!customerId,
  })
  const options = (customerId ? (data?.items ?? []) : []).map(({ id, title }) => ({
    value: id,
    label: title,
  }))
  if (current && !options.some((option) => option.value === current.id)) {
    options.unshift({ value: current.id, label: current.name })
  }
  if (!options.length) return null
  return <SelectField control={control} name={name} label="Oportunidade" options={options} />
}
