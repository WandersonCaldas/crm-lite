import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Pencil, Plus } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { useConfirm } from '@/components/confirm'
import { applyServerErrors, FormSheet, SelectField, TextField } from '@/components/form'
import { ListSkeleton, LoadError, Panel, Tag } from '@/components/page'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { plural } from '@/lib/format'
import { stageColorLabel } from '@/lib/labels'
import type { Stage, StageColor } from '@/lib/types'

export function StagesTab() {
  const [editing, setEditing] = useState<{ stage?: Stage } | null>(null)
  const query = useQuery({ queryKey: ['stages'], queryFn: () => api.get<Stage[]>('/stages') })
  const reorder = useMutation({ mutationFn: (ids: string[]) => api.post('/stages/reorder', { ids }) })
  const stages = query.data ?? []
  const open = stages.filter((stage) => stage.kind === 'Open')

  const move = (index: number, step: 1 | -1) => {
    const ids = open.map((stage) => stage.id)
    ;[ids[index], ids[index + step]] = [ids[index + step], ids[index]]
    reorder.mutate(ids)
  }
  return (
    <>
      <Panel
        title="Etapas do funil"
        className="max-w-3xl"
        action={
          <Button onClick={() => setEditing({})}>
            <Plus /> Adicionar etapa
          </Button>
        }
      >
        {query.isError ? (
          <LoadError error={query.error} retry={() => query.refetch()} />
        ) : !query.data ? (
          <ListSkeleton />
        ) : (
          <ol className="divide-y">
            {stages.map((stage, index) => (
              <li key={stage.id} className="flex items-center gap-1 py-2.5 pr-2 pl-4">
                <div className="min-w-0 flex-1">
                  <Tag color={stage.color} className="text-base font-semibold">
                    {stage.name}
                  </Tag>
                  <p className="text-sm text-muted-foreground">
                    {stage.kind === 'Open' ? `${stage.probability}% de chance` : 'Etapa final'},{' '}
                    {plural(stage.opportunityCount, 'oportunidade', 'oportunidades')}
                  </p>
                </div>
                {stage.kind === 'Open' && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Mover ${stage.name} para antes`}
                      disabled={index === 0 || reorder.isPending}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUp />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Mover ${stage.name} para depois`}
                      disabled={index === open.length - 1 || reorder.isPending}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown />
                    </Button>
                  </>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Editar ${stage.name}`}
                  onClick={() => setEditing({ stage })}
                >
                  <Pencil />
                </Button>
              </li>
            ))}
          </ol>
        )}
      </Panel>
      {editing && <StageForm stage={editing.stage} onClose={() => setEditing(null)} />}
    </>
  )
}

type Values = { name: string; color: StageColor; probability: string }

function StageForm({ stage, onClose }: { stage?: Stage; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null)
  const [confirm, dialog] = useConfirm()
  const form = useForm<Values>({
    defaultValues: {
      name: stage?.name ?? '',
      color: stage?.color ?? 'teal',
      probability: String(stage?.probability ?? 50),
    },
  })
  const save = useMutation({
    meta: { silent: true },
    mutationFn: (values: Values) => {
      const body = { ...values, probability: Number(values.probability) }
      return stage ? api.put(`/stages/${stage.id}`, body) : api.post('/stages', body)
    },
    onMutate: () => setError(null),
    onSuccess: () => {
      toast.success('Etapa salva.')
      onClose()
    },
    onError: (cause) => setError(applyServerErrors(cause, form.setError, ['name', 'color', 'probability'])),
  })
  const remove = useMutation({ mutationFn: (id: string) => api.delete(`/stages/${id}`), onSuccess: onClose })
  const isOpen = !stage || stage.kind === 'Open'
  return (
    <>
      <FormSheet
        open
        onOpenChange={onClose}
        title={stage ? 'Editar etapa' : 'Adicionar etapa'}
        onSubmit={form.handleSubmit((values) => save.mutate(values))}
        submitLabel="Salvar etapa"
        busy={save.isPending}
        error={error}
        footer={
          stage &&
          isOpen && (
            <Button
              type="button"
              variant="ghost"
              className="text-danger"
              onClick={() =>
                confirm({
                  title: `Excluir a etapa ${stage.name}?`,
                  description: 'Só é possível excluir etapas sem oportunidades.',
                  onConfirm: () => remove.mutateAsync(stage.id),
                })
              }
            >
              Excluir
            </Button>
          )
        }
      >
        <TextField control={form.control} name="name" label="Nome" maxLength={40} required />
        <SelectField
          control={form.control}
          name="color"
          label="Cor"
          className="half"
          required
          options={(Object.keys(stageColorLabel) as StageColor[]).map((color) => ({
            value: color,
            label: <Tag color={color}>{stageColorLabel[color]}</Tag>,
          }))}
        />
        {isOpen && (
          <TextField
            control={form.control}
            name="probability"
            label="Chance de fechar (%)"
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            className="half"
            hint="Usada na previsão do funil."
            rules={{
              validate: (value) =>
                (/^\d+$/.test(value) && Number(value) <= 100) || 'Informe um número de 0 a 100.',
            }}
            required
          />
        )}
      </FormSheet>
      {dialog}
    </>
  )
}
