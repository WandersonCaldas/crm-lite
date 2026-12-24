import { describe, expect, it } from 'vitest'
import { groupByDay } from './group-by-day'

const at = (date: Date) => ({ occurredAt: date.toISOString() })

describe('groupByDay', () => {
  it('separa pela meia-noite local, não pela UTC', () => {
    const items = [
      at(new Date(2026, 11, 24, 0, 5)),
      at(new Date(2026, 11, 23, 23, 55)),
      at(new Date(2026, 11, 23, 8, 0)),
    ]
    expect(groupByDay(items)).toEqual([
      { day: '2026-12-24', items: [items[0]] },
      { day: '2026-12-23', items: [items[1], items[2]] },
    ])
  })

  it('devolve lista vazia sem itens', () => {
    expect(groupByDay([])).toEqual([])
  })
})
