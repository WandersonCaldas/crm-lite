import { describe, expect, it } from 'vitest'
import type { Appointment } from '@/lib/types'
import { layoutDay, monthDays, onDay, weekDays } from './layout'

const day = new Date(2026, 11, 24)
const at = (hour: number, minute = 0, date = 24) => new Date(2026, 11, date, hour, minute).toISOString()
const event = (id: string, startsAt: string, endsAt: string): Appointment => ({
  id,
  title: id,
  description: null,
  type: 'Meeting',
  startsAt,
  endsAt,
  location: null,
  customer: null,
  opportunity: null,
  owner: null,
})
const summary = (appointments: Appointment[]) =>
  layoutDay(appointments, day).map(({ appointment, column, columns }) => [appointment.id, column, columns])

describe('layoutDay', () => {
  it('usa a largura toda quando não há sobreposição, mesmo com horários encostados', () => {
    expect(summary([event('a', at(9), at(10)), event('b', at(10), at(11))])).toEqual([
      ['a', 0, 1],
      ['b', 0, 1],
    ])
  })

  it('põe lado a lado e reaproveita a coluna que ficou livre', () => {
    const events = [event('a', at(9), at(12)), event('b', at(9, 30), at(10)), event('c', at(10), at(11))]
    expect(summary(events)).toEqual([
      ['a', 0, 2],
      ['b', 1, 2],
      ['c', 1, 2],
    ])
  })

  it('não deixa um grupo apertar o outro', () => {
    const events = [
      event('a', at(9), at(10)),
      event('b', at(9), at(10)),
      event('c', at(9), at(10)),
      event('d', at(14), at(15)),
    ]
    expect(summary(events).map(([, , columns]) => columns)).toEqual([3, 3, 3, 1])
  })

  it('trata eventos curtos pela altura mínima que ocupam na tela', () => {
    expect(summary([event('a', at(9), at(9, 10)), event('b', at(9, 15), at(10))])).toEqual([
      ['a', 0, 2],
      ['b', 1, 2],
    ])
  })

  it('limita ao dia o que atravessa a meia-noite', () => {
    const [previous, next] = layoutDay(
      [event('a', at(22, 0, 23), at(2)), event('b', at(23, 50), at(1, 0, 25))],
      day,
    )
    expect(previous).toMatchObject({ start: 0, end: 120 })
    expect(next).toMatchObject({ start: 1410, end: 1440 })
  })
})

describe('onDay', () => {
  it('exclui quem termina exatamente à meia-noite', () => {
    expect(onDay([event('a', at(22, 0, 23), at(0))], day)).toEqual([])
  })
})

describe('calendário', () => {
  it('começa na segunda e cobre semanas completas', () => {
    expect(weekDays(day).map((date) => date.getDate())).toEqual([21, 22, 23, 24, 25, 26, 27])
    const month = monthDays(day)
    expect(month[0].getDay()).toBe(1)
    expect(month.length % 7).toBe(0)
  })
})
