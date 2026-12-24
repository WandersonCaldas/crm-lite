import { useMemo, useRef, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { PosterMoney } from '@/components/money'
import { Tag } from '@/components/page'
import { Button } from '@/components/ui/button'
import { plural } from '@/lib/format'
import type { BoardStage, Opportunity } from '@/lib/types'
import { cn } from '@/lib/utils'
import { filterStages, findCard, placeCard, posterSize, type BoardFilter } from './board'
import { announcements, boardCollision, boardCoordinates, dataOf, screenReaderInstructions } from './board-dnd'
import { LostDialog } from './lost-dialog'
import { CardBody, OpportunityCard } from './opportunity-card'
import { StageStrip } from './stage-strip'
import { useBoard } from './stages'
import { useMoveOpportunity } from './use-move-opportunity'

/** Coluna encostada na borda esquerda; no fim da rolagem, a última. */
function nearestColumn(element: HTMLElement) {
  const columns = Array.from(element.children) as HTMLElement[]
  if (element.scrollLeft + element.clientWidth >= element.scrollWidth - 2) return columns.length - 1
  const distances = columns.map((column) => Math.abs(column.offsetLeft - element.scrollLeft))
  return distances.indexOf(Math.min(...distances))
}

type PendingLoss = { card: Opportunity; stageId: string; index: number }

/**
 * Enquanto alguém arrasta ou um movimento está sendo salvo, o quadro mostra `draft`,
 * uma cópia local. Assim uma atualização vinda do servidor nunca embaralha os cartões
 * no meio do gesto, e voltar ao estado real é só descartar a cópia.
 */
export function Kanban({ filter, onCreate }: { filter: BoardFilter; onCreate: (stageId: string) => void }) {
  const { data } = useBoard()
  const [draft, setDraft] = useState<BoardStage[] | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [loss, setLoss] = useState<PendingLoss | null>(null)
  const [visibleStage, setVisibleStage] = useState(0)
  const scroller = useRef<HTMLDivElement>(null)
  /** Quadro de antes do gesto; também indica que a cópia local está em uso. */
  const before = useRef<BoardStage[] | null>(null)

  const stages = useMemo(() => draft ?? data?.stages ?? [], [draft, data])
  const visible = useMemo(() => filterStages(stages, filter), [stages, filter])
  const active = activeId ? findCard(stages, activeId)?.card : undefined

  const largest = Math.max(...visible.map((stage) => stage.total))
  const showOwner = new Set(stages.flatMap(({ items }) => items.map((card) => card.owner?.id))).size > 1

  const { move, isMoving } = useMoveOpportunity(() => {
    if (!before.current) setDraft(null)
  })
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: boardCoordinates }),
  )

  const undo = () => {
    setDraft(isMoving() ? before.current : null)
    before.current = null
  }
  const save = (card: Opportunity, stageId: string, index: number, reason?: string, notice?: string) => {
    before.current = null
    const kind = stages.find((stage) => stage.id === stageId)?.kind
    const changedStage = reason !== undefined || card.stage.id !== stageId
    move.mutate({
      id: card.id,
      stageId,
      index,
      lostReason: kind === 'Lost' ? (reason ?? card.lostReason) : null,
      closing: changedStage && kind !== 'Open' ? kind : undefined,
      notice,
    })
  }
  /** Salva a posição que o cartão ocupa em `next`, perguntando o motivo quando for perda. */
  const commit = (next: BoardStage[], id: string, notice?: string) => {
    const origin = before.current && findCard(before.current, id)
    const target = findCard(next, id)
    if (!origin || !target || (origin.stage.id === target.stage.id && origin.index === target.index)) {
      undo()
      return
    }
    setDraft(next)
    if (target.stage.kind === 'Lost' && origin.stage.id !== target.stage.id) {
      setLoss({ card: origin.card, stageId: target.stage.id, index: target.index })
    } else save(origin.card, target.stage.id, target.index, undefined, notice)
  }

  const onDragStart = ({ active }: DragStartEvent) => {
    before.current = stages
    setDraft(stages)
    setActiveId(String(active.id))
  }
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    const id = String(active.id)
    const { type, stageId } = dataOf(over)
    if (findCard(stages, id)?.stage.id === stageId) return
    const rect = active.rect.current.translated
    const after = !!rect && rect.top > over.rect.top + over.rect.height / 2
    setDraft(placeCard(stages, id, stageId, type === 'card' ? { id: String(over.id), after } : undefined))
  }
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null)
    const id = String(active.id)
    const from = findCard(stages, id)
    const to = over && findCard(stages, String(over.id))
    const reordered =
      from && to && from.stage.id === to.stage.id
        ? placeCard(stages, id, to.stage.id, { id: to.card.id, after: from.index < to.index })
        : stages
    if (over) commit(reordered, id)
    else undo()
  }
  const moveTo = (card: Opportunity, stage: BoardStage) => {
    before.current = stages
    commit(placeCard(stages, card.id, stage.id), card.id, `Movida para ${stage.name}.`)
  }

  const showStage = (index: number) => {
    const element = scroller.current
    const column = element?.children[index] as HTMLElement | undefined
    if (column) element?.scrollTo({ left: column.offsetLeft, behavior: 'smooth' })
  }

  return (
    <>
      <StageStrip stages={visible} current={visibleStage} onSelect={showStage} />
      <DndContext
        sensors={sensors}
        collisionDetection={boardCollision}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        accessibility={{ announcements, screenReaderInstructions }}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setActiveId(null)
          undo()
        }}
      >
        <div
          ref={scroller}
          onScroll={({ currentTarget }) => setVisibleStage(nearestColumn(currentTarget))}
          className={cn(
            'relative -mx-4 flex overflow-x-auto border-t-2 border-foreground sm:-mx-6 lg:h-[calc(100dvh-13.5rem)] lg:min-h-112',
            !activeId && 'snap-x snap-mandatory md:snap-none',
          )}
        >
          {visible.map((stage, order) => (
            <Column key={stage.id} stage={stage} order={order} largest={largest} onCreate={onCreate}>
              {stage.items.map((card) => (
                <OpportunityCard
                  key={card.id}
                  card={card}
                  stage={stage}
                  order={order}
                  stages={stages}
                  showOwner={showOwner}
                  onMove={moveTo}
                />
              ))}
            </Column>
          ))}
        </div>
        <DragOverlay dropAnimation={null}>
          {active && <CardBody card={active} showOwner={showOwner} lifted />}
        </DragOverlay>
      </DndContext>
      {loss && (
        <LostDialog
          title={loss.card.title}
          onCancel={() => {
            setLoss(null)
            undo()
          }}
          onConfirm={(reason) => {
            setLoss(null)
            save(loss.card, loss.stageId, loss.index, reason)
          }}
        />
      )}
    </>
  )
}

function Column({
  stage,
  order,
  largest,
  onCreate,
  children,
}: {
  stage: BoardStage
  order: number
  /** Maior total do quadro, referência para o tamanho dos números. */
  largest: number
  onCreate: (stageId: string) => void
  children: React.ReactNode
}) {
  const { setNodeRef, active, over } = useDroppable({
    id: stage.id,
    data: { type: 'stage', stageId: stage.id, stageName: stage.name, order },
  })
  const receiving = !!active && !!over && dataOf(over)?.stageId === stage.id
  return (
    <section
      ref={setNodeRef}
      aria-label={stage.name}
      className={cn(
        'flex w-[calc(100%-2rem)] shrink-0 snap-start flex-col border-l transition-colors first:border-l-0 md:w-60 lg:w-auto lg:min-w-48 lg:flex-1',
        receiving && 'bg-brand-soft',
      )}
    >
      <header className="@container px-4 pt-2 pb-3 lg:px-3">
        {/* No celular o nome e a quantidade já estão no seletor de etapa. */}
        <div className="flex items-center gap-2 max-md:float-right md:min-h-8">
          <h2 className="min-w-0 truncate font-bold max-md:sr-only">
            <Tag color={stage.color} className="text-[0.9375rem]">
              {stage.name}
            </Tag>
          </h2>
          <span
            className="tabular text-sm text-muted-foreground max-md:hidden"
            aria-label={plural(stage.count, 'oportunidade', 'oportunidades')}
          >
            {stage.count}
          </span>
          {stage.kind === 'Open' ? (
            <Button
              variant="ghost"
              size="icon-sm"
              className="-mr-2 ml-auto size-11 md:size-8"
              aria-label={`Criar oportunidade em ${stage.name}`}
              onClick={() => onCreate(stage.id)}
            >
              <Plus />
            </Button>
          ) : (
            <span className="ml-auto text-[0.8125rem] whitespace-nowrap text-muted-foreground">30 dias</span>
          )}
        </div>
        {/* Todas as somas apoiam na mesma linha de base, por mais que o tamanho varie. */}
        <p className="flex h-13 items-end">
          <PosterMoney
            value={stage.total}
            className={cn(stage.total === 0 && 'text-muted-foreground')}
            style={{ fontSize: posterSize(stage.total, largest) }}
          />
        </p>
      </header>
      <SortableContext items={stage.items.map((card) => card.id)} strategy={verticalListSortingStrategy}>
        <ul className="flex min-h-32 flex-1 flex-col gap-2 px-4 pt-0.5 pb-4 lg:overflow-y-auto lg:px-2">
          {children}
          {stage.items.length === 0 && (
            <li className="rounded-sm border border-dashed border-input/60 px-3 py-5 text-sm text-muted-foreground">
              {stage.kind === 'Open' ? 'Etapa vazia' : `Nada em ${stage.name.toLowerCase()} nos últimos 30 dias`}
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  )
}
