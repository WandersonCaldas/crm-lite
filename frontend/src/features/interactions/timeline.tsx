import { useState } from 'react'
import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { EllipsisVertical } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { useConfirm } from '@/components/confirm'
import { Empty, ListSkeleton, LoadError } from '@/components/page'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { api } from '@/lib/api'
import { monthShort, time } from '@/lib/format'
import { interactionTypeLabel } from '@/lib/labels'
import { useCanDelete } from '@/lib/query'
import type { Interaction, Paged } from '@/lib/types'
import { groupByDay } from './group-by-day'
import { InteractionForm, type InteractionScope } from './interaction-form'

function dayLabel(day: string) {
  const days = differenceInCalendarDays(new Date(), parseISO(day))
  if (days === 0) return 'hoje'
  if (days === 1) return 'ontem'
  const [year, month] = day.split('-')
  const name = monthShort(`${year}-${month}`)
  return Number(year) === new Date().getFullYear() ? name : `${name} ${year}`
}

/** Histórico de contatos com registro rápido. Já traz título e superfície próprios. */
export function InteractionTimeline({ customerId, leadId, opportunityId }: InteractionScope) {
  const scope = { customerId, leadId, opportunityId }
  const query = useInfiniteQuery({
    queryKey: ['interactions', scope],
    queryFn: ({ pageParam }) =>
      api.get<Paged<Interaction>>('/interactions', { ...scope, page: pageParam, pageSize: 15 }),
    initialPageParam: 1,
    getNextPageParam: ({ page, pageSize, total }) => (page * pageSize < total ? page + 1 : undefined),
  })
  const [confirm, dialog] = useConfirm()
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/interactions/${id}`),
    onSuccess: () => toast.success('Registro excluído.'),
  })
  const items = query.data?.pages.flatMap((page) => page.items)

  return (
    <section className="rounded-md bg-card max-sm:-mx-4 max-sm:rounded-none">
      <h2 className="sr-only">Histórico</h2>
      <div className="border-b-2 border-foreground p-4 sm:p-6">
        <InteractionForm key={customerId ?? leadId ?? opportunityId} scope={scope} />
      </div>
      {items ? (
        items.length === 0 ? (
          <Empty title="A conversa começa aqui" className="sm:py-10">
            Registre o primeiro contato no campo acima. Toda a equipe passa a ver o que foi combinado.
          </Empty>
        ) : (
          <ol className="divide-y">
            {groupByDay(items).map(({ day, items: entries }) => (
              <li key={day} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-3 px-4 py-4 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:px-6 sm:py-5">
                <p className="text-sm leading-tight text-muted-foreground">
                  <span className="poster tabular block text-3xl text-foreground sm:text-4xl">{day.slice(8)}</span>
                  {dayLabel(day)}
                </p>
                <ol className="grid gap-5">
                  {entries.map((item) => (
                    <Entry
                      key={item.id}
                      interaction={item}
                      showOpportunity={!opportunityId}
                      onDelete={() =>
                        confirm({
                          title: 'Excluir este registro?',
                          onConfirm: () => remove.mutateAsync(item.id),
                        })
                      }
                    />
                  ))}
                </ol>
              </li>
            ))}
          </ol>
        )
      ) : query.isError ? (
        <div className="p-4 sm:p-6">
          <LoadError error={query.error} retry={() => query.refetch()} />
        </div>
      ) : (
        <ListSkeleton rows={4} />
      )}
      {query.hasNextPage && (
        <button
          type="button"
          disabled={query.isFetchingNextPage}
          onClick={() => query.fetchNextPage()}
          className="h-14 w-full rounded-b-md border-t px-4 text-left font-semibold outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset disabled:text-muted-foreground sm:pl-[6.75rem]"
        >
          {query.isFetchingNextPage ? 'Carregando...' : 'Ver registros mais antigos'}
        </button>
      )}
      {dialog}
    </section>
  )
}

function Entry({
  interaction,
  showOpportunity,
  onDelete,
}: {
  interaction: Interaction
  showOpportunity: boolean
  onDelete: () => void
}) {
  const { type, content, occurredAt, user, opportunity } = interaction
  const [editing, setEditing] = useState(false)
  const canChange = useCanDelete(user?.id)
  const clock = (
    <time dateTime={occurredAt} className="tabular">
      {time(occurredAt)}
    </time>
  )

  if (type === 'System')
    return (
      <li className="text-sm text-muted-foreground">
        {clock} <span className="ml-1 break-words">{content}</span>
      </li>
    )
  if (editing)
    return (
      <li>
        <InteractionForm interaction={interaction} onDone={() => setEditing(false)} />
      </li>
    )

  return (
    <li>
      <div className="flex min-h-8 items-start justify-between gap-2">
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm text-muted-foreground">
          {clock}
          <span className="text-[0.9375rem] font-bold text-foreground">{interactionTypeLabel[type]}</span>
          {user && <span>{user.name}</span>}
        </p>
        {canChange && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="-mt-2.5 -mr-3 -mb-2 text-muted-foreground sm:-mt-1.5 sm:-mr-2"
                aria-label="Opções do registro"
              >
                <EllipsisVertical />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setEditing(true)}>Editar</DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <p className="max-w-[65ch] text-base leading-relaxed break-words whitespace-pre-wrap">{content}</p>
      {showOpportunity && opportunity && (
        <Link
          to={`/app/oportunidades/${opportunity.id}`}
          className="flex max-w-full items-center text-sm text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-current max-sm:min-h-11 sm:mt-1.5 sm:w-fit"
        >
          <span className="truncate">{opportunity.name}</span>
        </Link>
      )}
    </li>
  )
}
