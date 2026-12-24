import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { PosterMoney } from '@/components/money'
import { OwnerFilter } from '@/components/form'
import { Empty, LoadError, Page, Panel, SearchInput } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { plural } from '@/lib/format'
import { useCreateParam, useFilters } from '@/lib/hooks'
import { filterStages } from './board'
import { Kanban } from './kanban'
import { OpportunityForm } from './opportunity-form'
import { useBoard } from './stages'

export default function PipelinePage() {
  const { data, error, refetch } = useBoard()
  const { filters, setFilter, clear, active } = useFilters(['busca', 'responsavel'])
  const { busca: search, responsavel: ownerId } = filters
  const [creating, setCreating] = useCreateParam()
  const [stageId, setStageId] = useState<string>()

  const filter = useMemo(() => ({ search, ownerId }), [search, ownerId])
  const visible = useMemo(() => filterStages(data?.stages ?? [], filter), [data, filter])
  const open = visible.filter((stage) => stage.kind === 'Open')
  const openValue = open.reduce((sum, stage) => sum + stage.total, 0)
  const openCount = open.reduce((sum, stage) => sum + stage.count, 0)
  const total = data?.stages.reduce((sum, stage) => sum + stage.items.length, 0)
  const nothingFound =
    active && !!total && visible.every((stage) => !stage.items.length)

  const create = (stage?: string) => {
    setStageId(stage)
    setCreating(true)
  }
  const createButton = (
    <Button onClick={() => create()}>
      <Plus /> Nova oportunidade
    </Button>
  )

  return (
    <Page
      wide
      documentTitle="Funil"
      title={
        total ? (
          <span className="flex flex-wrap items-end gap-x-3 gap-y-1.5">
            <PosterMoney value={openValue} className="text-[3.25rem] sm:text-[5rem]" />
            <span className="pb-[0.2em] text-[1.375rem] sm:text-[1.75rem]">
              em {plural(openCount, 'negócio aberto', 'negócios abertos')}
            </span>
          </span>
        ) : (
          'Funil'
        )
      }
      actions={total !== 0 && <div className="max-lg:hidden">{createButton}</div>}
    >
      <div className="mb-3 flex flex-wrap gap-2">
        <SearchInput
          value={search}
          onChange={(value) => setFilter('busca', value)}
          placeholder="Buscar oportunidade ou cliente"
        />
        <OwnerFilter value={ownerId} onChange={(value) => setFilter('responsavel', value)} />
      </div>

      {data ? (
        <>
          {total === 0 && (
            <Panel className="mb-3">
              <Empty title="Seu funil está vazio" action={createButton}>
                Cadastre a primeira oportunidade e arraste o cartão conforme a venda avança.
              </Empty>
            </Panel>
          )}
          {nothingFound && (
            <Panel className="mb-3">
              <Empty
                title="Nenhuma oportunidade com esses filtros"
                action={
                  <Button variant="outline" onClick={clear}>
                    Limpar filtros
                  </Button>
                }
              />
            </Panel>
          )}
          <Kanban filter={filter} onCreate={create} />
        </>
      ) : error ? (
        <LoadError error={error} retry={refetch} />
      ) : (
        <div className="flex gap-2 overflow-hidden" aria-busy="true" aria-label="Carregando">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-96 w-full shrink-0 md:w-60 lg:w-auto lg:flex-1" />
          ))}
        </div>
      )}

      <OpportunityForm
        open={creating}
        onOpenChange={(open) => {
          setCreating(open)
          if (!open) setStageId(undefined)
        }}
        defaults={{ stageId }}
      />
    </Page>
  )
}
