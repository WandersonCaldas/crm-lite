import {
  closestCenter,
  getFirstCollision,
  pointerWithin,
  rectIntersection,
  type Announcements,
  type CollisionDetection,
  type DroppableContainer,
  type KeyboardCoordinateGetter,
  type Over,
} from '@dnd-kit/core'

type DragData = {
  type: 'card' | 'stage'
  stageId: string
  stageName: string
  /** Ordem da etapa no quadro. */
  order: number
  title?: string
  sortable?: { index: number; items: string[] }
}
export const dataOf = (entry: Pick<DroppableContainer, 'data'>) => entry.data.current as DragData

/** Primeiro decide a coluna, depois o cartão mais próximo dentro dela. */
export const boardCollision: CollisionDetection = (args) => {
  const stages = args.droppableContainers.filter((entry) => dataOf(entry)?.type === 'stage')
  const inStages = { ...args, droppableContainers: stages }
  const hits = args.pointerCoordinates ? pointerWithin(inStages) : rectIntersection(inStages)
  const stageId = getFirstCollision(hits.length ? hits : closestCenter(inStages), 'id')
  const cards = args.droppableContainers.filter(
    (entry) => dataOf(entry)?.type === 'card' && dataOf(entry).stageId === stageId,
  )
  return closestCenter({
    ...args,
    droppableContainers: cards.length ? cards : stages.filter((entry) => entry.id === stageId),
  })
}

/** Setas verticais andam entre cartões; horizontais, entre etapas. */
export const boardCoordinates: KeyboardCoordinateGetter = (event, { context }) => {
  const { active, over, droppableContainers, droppableRects } = context
  if (!event.code.startsWith('Arrow') || !active) return
  event.preventDefault()

  const entries = droppableContainers.getEnabled()
  const current = dataOf(over ?? active)
  const cardsOf = (stageId: string) =>
    entries
      .filter((entry) => dataOf(entry)?.type === 'card' && dataOf(entry).stageId === stageId)
      .sort((a, b) => (dataOf(a).sortable?.index ?? 0) - (dataOf(b).sortable?.index ?? 0))
  const index = current.sortable?.index ?? 0

  let target: DroppableContainer | undefined
  if (event.code === 'ArrowUp') target = cardsOf(current.stageId)[index - 1]
  else if (event.code === 'ArrowDown') target = cardsOf(current.stageId)[index + 1]
  else {
    const order = current.order + (event.code === 'ArrowRight' ? 1 : -1)
    const stage = entries.find((entry) => dataOf(entry)?.type === 'stage' && dataOf(entry).order === order)
    const cards = stage ? cardsOf(dataOf(stage).stageId) : []
    target = cards[Math.min(index, cards.length - 1)] ?? stage
  }
  const rect = target && droppableRects.get(target.id)
  return rect ? { x: rect.left, y: rect.top } : undefined
}

const place = (over: Over | null) => {
  if (!over) return 'fora do quadro'
  const { stageName, sortable } = dataOf(over)
  return sortable
    ? `etapa ${stageName}, posição ${sortable.index + 1} de ${sortable.items.length}`
    : `etapa ${stageName}`
}

export const announcements: Announcements = {
  onDragStart: ({ active }) => `${dataOf(active).title} selecionada, na etapa ${dataOf(active).stageName}.`,
  onDragOver: ({ over }) => `Agora em: ${place(over)}.`,
  onDragEnd: ({ active, over }) => `${dataOf(active).title} solta em: ${place(over)}.`,
  onDragCancel: ({ active }) => `Movimento cancelado. ${dataOf(active).title} voltou para o lugar.`,
}

export const screenReaderInstructions = {
  draggable:
    'Pressione espaço ou Enter para pegar a oportunidade. Use as setas para cima e para baixo para mudar a ordem e as setas para os lados para mudar de etapa. Pressione espaço ou Enter para soltar, ou Esc para cancelar.',
}
