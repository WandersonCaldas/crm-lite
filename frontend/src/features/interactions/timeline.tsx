import { useState } from 'react'
import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import { differenceInCalendarDays, parseISO } from 'date-fns'
import {
  EllipsisVertical,
  History,
  Mail,
  MessageCircle,
  Phone,
  StickyNote,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { useConfirm } from '@/components/confirm'
import { Empty, ListSkeleton, LoadError, Panel } from '@/components/page'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { api } from '@/lib/api'
import { dateTime, time } from '@/lib/format'
import { interactionTypeLabel } from '@/lib/labels'
import { useCanDelete } from '@/lib/query'
import type { Interaction, InteractionType, Paged } from '@/lib/types'
import { InteractionForm, type InteractionScope } from './interaction-form'

const typeIcon: Record<InteractionType, LucideIcon> = {
  Note: StickyNote,
  Call: Phone,
  Email: Mail,
  WhatsApp: MessageCircle,
  Meeting: Users,
  System: History,
}

function moment(iso: string) {
  const days = differenceInCalendarDays(new Date(), parseISO(iso))
  if (days === 0) return `hoje às ${time(iso)}`
  if (days === 1) return `ontem às ${time(iso)}`
  return dateTime(iso)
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
    <Panel title="Histórico">
      <div className="border-b p-4">
        <InteractionForm key={customerId ?? leadId ?? opportunityId} scope={scope} />
      </div>
      {items ? (
        items.length === 0 ? (
          <Empty title="Nenhum contato registrado">
            Anote a primeira conversa acima. Ela fica visível para toda a equipe.
          </Empty>
        ) : (
          <ol className="divide-y">
            {items.map((item) => (
              <TimelineItem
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
        )
      ) : query.isError ? (
        <div className="p-4">
          <LoadError error={query.error} retry={() => query.refetch()} />
        </div>
      ) : (
        <ListSkeleton rows={4} />
      )}
      {query.hasNextPage && (
        <div className="border-t p-2">
          <Button
            variant="ghost"
            className="w-full"
            disabled={query.isFetchingNextPage}
            onClick={() => query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? 'Carregando...' : 'Carregar mais'}
          </Button>
        </div>
      )}
      {dialog}
    </Panel>
  )
}

function TimelineItem({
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
  const Icon = typeIcon[type]
  const system = type === 'System'

  if (editing)
    return (
      <li className="p-4">
        <InteractionForm interaction={interaction} onDone={() => setEditing(false)} />
      </li>
    )

  return (
    <li className="flex gap-3 px-4 py-3">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted-foreground">
          {!system && <span className="font-bold text-foreground">{interactionTypeLabel[type]}</span>}
          {!system && ' · '}
          <time dateTime={occurredAt} className="tabular">
            {moment(occurredAt)}
          </time>
          {user && ` · ${user.name}`}
        </p>
        <p className={system ? 'text-sm break-words' : 'mt-1 break-words whitespace-pre-wrap'}>{content}</p>
        {showOpportunity && opportunity && (
          <Link
            to={`/app/oportunidades/${opportunity.id}`}
            className="mt-1 inline-block max-w-full truncate align-bottom text-sm font-medium text-link hover:underline"
          >
            {opportunity.name}
          </Link>
        )}
      </div>
      {canChange && !system && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="-my-1 -mr-2" aria-label="Opções do registro">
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
    </li>
  )
}
