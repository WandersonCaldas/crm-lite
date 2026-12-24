import { useState, type ReactNode } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useConfirm } from '@/components/confirm'
import { PosterMoney } from '@/components/money'
import { ListSkeleton, LoadError, Page, Tag } from '@/components/page'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { InteractionTimeline } from '@/features/interactions/timeline'
import { api } from '@/lib/api'
import { ago, date, due, isPast } from '@/lib/format'
import { sourceLabel } from '@/lib/labels'
import { useCanDelete } from '@/lib/query'
import type { Opportunity, Stage, StageKind } from '@/lib/types'
import { LinkedAppointments, LinkedTasks } from './linked-panels'
import { LostDialog } from './lost-dialog'
import { OpportunityForm } from './opportunity-form'
import { StageBar } from './stage-bar'
import { useStages } from './stages'
import { useMoveOpportunity } from './use-move-opportunity'

export default function OpportunityPage() {
  const { id = '' } = useParams()
  const { data, error, refetch } = useQuery({
    queryKey: ['opportunities', id],
    queryFn: () => api.get<Opportunity>(`/opportunities/${id}`),
  })
  if (data) return <Detail key={data.id} opportunity={data} />
  return (
    <Page title="Oportunidade">
      {error ? <LoadError error={error} retry={refetch} /> : <ListSkeleton rows={4} />}
    </Page>
  )
}

function Detail({ opportunity }: { opportunity: Opportunity }) {
  const navigate = useNavigate()
  const { data: stages = [] } = useStages()
  const { move } = useMoveOpportunity()
  const canDelete = useCanDelete(opportunity.owner?.id)
  const [confirm, dialog] = useConfirm()
  const [editing, setEditing] = useState(false)
  const [losing, setLosing] = useState(false)

  const remove = useMutation({
    mutationFn: async () => {
      await api.delete(`/opportunities/${opportunity.id}`)
      // Sai antes da invalidação global para não buscar de novo o que foi excluído.
      await navigate('/app/funil', { replace: true, flushSync: true })
    },
    onSuccess: () => toast.success('Oportunidade excluída.'),
  })

  const moveTo = (stage: Stage, lostReason: string | null = null) =>
    move.mutate({
      id: opportunity.id,
      stageId: stage.id,
      index: 0,
      lostReason,
      closing: stage.kind === 'Open' ? undefined : stage.kind,
    })
  const stageOf = (kind: StageKind) => stages.find((stage) => stage.kind === kind)
  const won = stageOf('Won')
  const lost = stageOf('Lost')
  const stage = stages.find(({ id }) => move.isPending && id === move.variables.stageId) ?? opportunity.stage

  return (
    <Page
      title={opportunity.title}
      description={
        <Link to={`/app/clientes/${opportunity.customer.id}`} className="-my-2.5 inline-block py-2.5 text-base font-semibold text-link hover:underline">
          {opportunity.customer.name}
        </Link>
      }
      actions={
        <>
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil /> Editar
          </Button>
          {canDelete && (
            <Button
              variant="outline"
              size="icon"
              aria-label="Excluir oportunidade"
              onClick={() =>
                confirm({
                  title: 'Excluir esta oportunidade?',
                  description: 'As conversas registradas continuam na página do cliente. Esta ação não pode ser desfeita.',
                  onConfirm: () => remove.mutateAsync(),
                })
              }
            >
              <Trash2 className="text-danger" />
            </Button>
          )}
        </>
      }
    >
      <section aria-label="Andamento" className="mb-8 border-t-2 border-foreground pt-5">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-x-12 gap-y-5">
          <div>
            <PosterMoney value={opportunity.value} className="text-[4rem] sm:text-[6.5rem]" />
            <p className="mt-3">
              <Tag color={stage.color} className="text-lg font-bold">
                {stage.name}
              </Tag>{' '}
              <span className="text-muted-foreground">{ago(opportunity.stageChangedAt)}</span>
            </p>
            {opportunity.lostReason && (
              <p className="mt-1 max-w-prose break-words">Motivo: {opportunity.lostReason}</p>
            )}
          </div>
          <Facts opportunity={opportunity} />
        </div>

        {stage.kind === 'Open' ? (
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="min-w-0 flex-1">
              <StageBar
                stages={stages}
                currentId={stage.id}
                busy={move.isPending}
                onSelect={(next) => moveTo(next)}
              />
            </div>
            {/* No celular as duas decisões ficam ao alcance do polegar, acima da barra de navegação. */}
            <div className="flex gap-2 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-[calc(4rem+env(safe-area-inset-bottom))] max-sm:z-20 max-sm:border-t max-sm:bg-card max-sm:px-4 max-sm:py-2 max-sm:[&>*]:flex-1">
              {lost && (
                <Button
                  variant="outline"
                  className="h-11 sm:h-11"
                  disabled={move.isPending}
                  onClick={() => setLosing(true)}
                >
                  Marcar perdida
                </Button>
              )}
              {won && (
                <Button className="h-11 px-6 sm:h-11" disabled={move.isPending} onClick={() => moveTo(won)}>
                  Marcar ganha
                </Button>
              )}
            </div>
          </div>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" disabled={move.isPending}>
                Reabrir em
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {stages
                .filter(({ kind }) => kind === 'Open')
                .map((target) => (
                  <DropdownMenuItem
                    key={target.id}
                    className="min-h-11 sm:min-h-8"
                    onSelect={() => moveTo(target)}
                  >
                    <Tag color={target.color}>{target.name}</Tag>
                  </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </section>

      <div className="grid items-start gap-6 max-sm:pb-16 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid min-w-0 gap-6 lg:col-start-2 lg:row-start-1">
          {opportunity.notes && (
            <p className="text-base break-words whitespace-pre-line">{opportunity.notes}</p>
          )}
          <LinkedTasks opportunity={opportunity} />
          <LinkedAppointments opportunity={opportunity} />
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <InteractionTimeline opportunityId={opportunity.id} />
        </div>
      </div>

      <OpportunityForm open={editing} onOpenChange={setEditing} opportunity={opportunity} />
      {losing && lost && (
        <LostDialog
          title={opportunity.title}
          onCancel={() => setLosing(false)}
          onConfirm={(reason) => {
            setLosing(false)
            moveTo(lost, reason)
          }}
        />
      )}
      {dialog}
    </Page>
  )
}

function Facts({ opportunity }: { opportunity: Opportunity }) {
  const { expectedCloseDate, closedAt } = opportunity
  const late = !closedAt && !!expectedCloseDate && isPast(expectedCloseDate)
  const facts: [string, ReactNode][] = [
    [
      'Previsão',
      expectedCloseDate && (
        <span className={late ? 'font-bold text-danger' : undefined}>
          {date(expectedCloseDate)}
          {late && `, venceu ${due(expectedCloseDate)}`}
        </span>
      ),
    ],
    ['Fechou em', closedAt && date(closedAt)],
    ['Contato', opportunity.contact?.name],
    ['Origem', opportunity.source && sourceLabel[opportunity.source]],
    ['Responsável', opportunity.owner?.name],
    ['Criada em', date(opportunity.createdAt)],
  ]
  return (
    <dl className="tabular grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-5 sm:w-80">
      {facts
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label} className="col-span-2 grid grid-cols-subgrid border-b py-1.5">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-semibold break-words">{value}</dd>
          </div>
        ))}
    </dl>
  )
}
