import type { ReactNode } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { EllipsisVertical, GripVertical } from 'lucide-react'
import { Link } from 'react-router'
import { PosterMoney } from '@/components/money'
import { Avatar, Tag } from '@/components/page'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { dateShort, due, isPast } from '@/lib/format'
import type { BoardStage, Opportunity } from '@/lib/types'
import { cn } from '@/lib/utils'

function Deadline({ card, lifted }: { card: Opportunity; lifted?: boolean }) {
  if (card.closedAt) return <span>Fechou em {dateShort(card.closedAt)}</span>
  if (!card.expectedCloseDate) return <span>Sem previsão</span>
  if (isPast(card.expectedCloseDate)) {
    return (
      <span className={cn('font-bold', !lifted && 'text-danger')}>Venceu {due(card.expectedCloseDate)}</span>
    )
  }
  return <span>Fecha {due(card.expectedCloseDate)}</span>
}

/** Como no cartaz de loja, o preço vem primeiro e maior que tudo. */
export function CardBody({
  card,
  showOwner,
  lifted,
  actions,
}: {
  card: Opportunity
  showOwner: boolean
  /** Na mão de quem arrasta: vira cartaz amarelo. */
  lifted?: boolean
  actions?: ReactNode
}) {
  return (
    <div
      className={cn(
        'group/card relative rounded-sm bg-card px-3 pt-2.5 pb-2 ring-1 ring-border transition-shadow hover:ring-foreground/50 has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring',
        lifted &&
          '-rotate-2 cursor-grabbing bg-brand text-brand-foreground shadow-xl ring-0 [&_.quiet]:text-brand-foreground',
      )}
    >
      <div className="flex min-h-7 items-center justify-between gap-1">
        <PosterMoney value={card.value} className="min-w-0 text-[1.625rem]" />
        {actions}
      </div>
      <Link
        to={`/app/oportunidades/${card.id}`}
        draggable={false}
        className="mt-1 block leading-snug font-semibold break-words outline-none after:absolute after:inset-0"
      >
        {card.title}
      </Link>
      <p className="quiet truncate text-[0.8125rem] text-muted-foreground">{card.customer.name}</p>
      <p className="quiet mt-1.5 flex items-center justify-between gap-2 text-[0.8125rem] text-muted-foreground">
        <Deadline card={card} lifted={lifted} />
        {showOwner && card.owner && <Avatar name={card.owner.name} className="size-6 text-[0.625rem]" />}
      </p>
    </div>
  )
}

export function OpportunityCard({
  card,
  stage,
  order,
  stages,
  showOwner,
  onMove,
}: {
  card: Opportunity
  stage: BoardStage
  order: number
  stages: BoardStage[]
  showOwner: boolean
  onMove: (card: Opportunity, stage: BoardStage) => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({
      id: card.id,
      data: { type: 'card', stageId: stage.id, stageName: stage.name, order, title: card.title },
    })
  // Mouse e toque pegam o cartão inteiro; o teclado usa a alça, para o link continuar abrindo com Enter.
  const { onKeyDown, ...pointerListeners } = listeners ?? {}
  const stop = (event: React.SyntheticEvent) => event.stopPropagation()

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'touch-manipulation select-none [-webkit-touch-callout:none]',
        // O lugar vazio mostra onde o cartão vai cair.
        isDragging &&
          'rounded-sm outline-2 -outline-offset-2 outline-foreground/60 outline-dashed [&>*]:invisible',
      )}
      {...pointerListeners}
    >
      <CardBody
        card={card}
        showOwner={showOwner}
        actions={
          <div className="relative z-10 -my-2 -mr-2 flex items-center">
            <button
              type="button"
              ref={setActivatorNodeRef}
              {...attributes}
              onKeyDown={onKeyDown as React.KeyboardEventHandler | undefined}
              aria-roledescription="item arrastável"
              aria-label={`Mover pelo teclado: ${card.title}`}
              className="sr-only rounded-sm bg-brand text-brand-foreground focus:not-sr-only focus:flex focus:size-7 focus:items-center focus:justify-center"
            >
              <GripVertical className="size-4" aria-hidden />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild onMouseDown={stop} onTouchStart={stop}>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Mover ${card.title} para outra etapa`}
                  className="size-11 text-muted-foreground sm:size-7"
                >
                  <EllipsisVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onMouseDown={stop} onTouchStart={stop} onKeyDown={stop}>
                <DropdownMenuLabel>Mover para</DropdownMenuLabel>
                {stages
                  .filter((target) => target.id !== stage.id)
                  .map((target) => (
                    <DropdownMenuItem
                      key={target.id}
                      className="min-h-11 sm:min-h-8"
                      onSelect={() => onMove(card, target)}
                    >
                      <Tag color={target.color}>{target.name}</Tag>
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        }
      />
    </li>
  )
}
