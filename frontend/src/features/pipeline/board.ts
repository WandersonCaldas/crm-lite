import type { BoardStage, Opportunity } from '@/lib/types'

export type BoardFilter = { search: string; ownerId: string }

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/**
 * O filtro roda no cliente para o quadro completo continuar em memória:
 * a API espera a posição na coluna inteira, não na lista filtrada.
 */
export function filterStages(stages: BoardStage[], { search, ownerId }: BoardFilter): BoardStage[] {
  const term = normalize(search.trim())
  if (!term && !ownerId) return stages
  const matches = (card: Opportunity) =>
    (!ownerId || card.owner?.id === ownerId) &&
    (!term || normalize(`${card.title} ${card.customer.name} ${card.contact?.name ?? ''}`).includes(term))
  return stages.map((stage) => {
    const items = stage.items.filter(matches)
    return { ...stage, items, count: items.length, total: items.reduce((sum, card) => sum + card.value, 0) }
  })
}

export function findCard(stages: BoardStage[], id: string) {
  for (const stage of stages) {
    const index = stage.items.findIndex((card) => card.id === id)
    if (index >= 0) return { stage, index, card: stage.items[index] }
  }
  return null
}

/** Põe o cartão antes ou depois de outro na etapa de destino; sem vizinho, vai para o topo. */
export function placeCard(
  stages: BoardStage[],
  id: string,
  stageId: string,
  neighbor?: { id: string; after: boolean },
): BoardStage[] {
  const found = findCard(stages, id)
  if (!found || neighbor?.id === id) return stages
  return stages.map((stage) => {
    const leaving = stage.id === found.stage.id
    const entering = stage.id === stageId
    if (!leaving && !entering) return stage
    const items = stage.items.filter((card) => card.id !== id)
    if (entering) {
      const position = neighbor ? items.findIndex((card) => card.id === neighbor.id) : -1
      const { color, kind, name, probability } = stage
      const card = { ...found.card, stage: { id: stage.id, color, kind, name, probability } }
      items.splice(position < 0 ? 0 : position + (neighbor?.after ? 1 : 0), 0, card)
    }
    const change = Number(entering) - Number(leaving)
    return {
      ...stage,
      items,
      count: stage.count + change,
      total: stage.total + change * found.card.value,
    }
  })
}

/**
 * Tamanho da soma da etapa: cresce com a fatia do dinheiro, para o olho achar
 * onde ele está, e encolhe quando o número não cabe na largura da coluna.
 */
export function posterSize(total: number, largest: number) {
  const share = largest > 0 ? total / largest : 0
  const preferred = 1.5 + Math.sqrt(share) * 1.75
  const digits = Math.trunc(total).toLocaleString('pt-BR').length
  // Largura aproximada em "em": algarismos condensados mais "R$" e centavos pequenos.
  const width = digits * 0.5 + 1.2
  return `min(${preferred.toFixed(2)}rem, ${(100 / width).toFixed(1)}cqw)`
}
