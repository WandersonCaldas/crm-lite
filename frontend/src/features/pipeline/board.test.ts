import { describe, expect, it } from 'vitest'
import type { BoardStage, Opportunity } from '@/lib/types'
import { filterStages, findCard, placeCard, posterSize } from './board'

const ana = { id: 'ana', name: 'Ana' }
const bia = { id: 'bia', name: 'Bia' }

function card(id: string, value: number, owner = ana): Opportunity {
  return {
    id,
    title: `Venda ${id}`,
    customer: { id: 'c', name: 'Padaria São João' },
    contact: null,
    stage: { id: '', name: '', color: 'slate', kind: 'Open', probability: 0 },
    value,
    expectedCloseDate: null,
    source: null,
    notes: null,
    lostReason: null,
    owner,
    position: 0,
    createdAt: '',
    updatedAt: '',
    closedAt: null,
    stageChangedAt: '',
  }
}
function stage(id: string, items: Opportunity[]): BoardStage {
  return {
    id,
    name: id,
    color: 'blue',
    kind: 'Open',
    probability: 10,
    position: 0,
    opportunityCount: items.length,
    count: items.length,
    total: items.reduce((sum, item) => sum + item.value, 0),
    items,
  }
}
const board = [stage('novo', [card('a', 10), card('b', 20, bia), card('c', 30)]), stage('proposta', [card('d', 40)])]
const ids = (stages: BoardStage[]) => stages.map(({ items }) => items.map((item) => item.id).join(''))

describe('placeCard', () => {
  it('reordena dentro da etapa sem mudar os totais', () => {
    const next = placeCard(board, 'a', 'novo', { id: 'c', after: true })
    expect(ids(next)).toEqual(['bca', 'd'])
    expect(next[0]).toMatchObject({ count: 3, total: 60 })
  })

  it('muda de etapa atualizando quantidade, total e a etapa do cartão', () => {
    const next = placeCard(board, 'b', 'proposta', { id: 'd', after: false })
    expect(ids(next)).toEqual(['ac', 'bd'])
    expect(next[0]).toMatchObject({ count: 2, total: 40 })
    expect(next[1]).toMatchObject({ count: 2, total: 60 })
    expect(findCard(next, 'b')?.card.stage.id).toBe('proposta')
  })

  it('vai para o topo quando não há vizinho', () => {
    expect(ids(placeCard(board, 'c', 'proposta'))).toEqual(['ab', 'cd'])
  })

  it('não altera o quadro original nem reage a cartão desconhecido', () => {
    placeCard(board, 'a', 'proposta')
    expect(ids(board)).toEqual(['abc', 'd'])
    expect(placeCard(board, 'x', 'proposta')).toBe(board)
  })

  it('usa a posição da coluna inteira mesmo com filtro ativo', () => {
    const visible = filterStages(board, { search: '', ownerId: 'ana' })
    expect(ids(visible)).toEqual(['ac', 'd'])
    const next = placeCard(board, 'd', 'novo', { id: visible[0].items[1].id, after: false })
    expect(findCard(next, 'd')?.index).toBe(2)
  })
})

describe('filterStages', () => {
  it('ignora acentos e caixa e recalcula os totais', () => {
    const [first] = filterStages(board, { search: 'sao joao', ownerId: 'bia' })
    expect(first).toMatchObject({ count: 1, total: 20 })
  })
})

describe('posterSize', () => {
  const rem = (size: string) => Number(size.match(/([\d.]+)rem/)?.[1])
  it('cresce com a fatia do dinheiro e aceita quadro zerado', () => {
    expect(rem(posterSize(100, 100))).toBeGreaterThan(rem(posterSize(10, 100)))
    expect(rem(posterSize(0, 0))).toBe(1.5)
  })
})
