import { describe, expect, it } from 'vitest'
import type { Task } from '@/lib/types'
import { groupByDay } from './group'

const task = (id: string, dueDate: string | null, completedAt: string | null = null): Task => ({
  id,
  title: id,
  description: null,
  dueDate,
  remindAt: null,
  priority: 'Normal',
  isDone: !!completedAt,
  completedAt,
  customer: null,
  lead: null,
  opportunity: null,
  owner: null,
  createdAt: '',
})
const summary = (groups: ReturnType<typeof groupByDay>) =>
  groups.map(({ day, tasks }) => [day, tasks.map(({ id }) => id).join('')])

describe('groupByDay', () => {
  it('junta tarefas do mesmo prazo e deixa as sem prazo no próprio grupo', () => {
    const tasks = [task('a', '2026-12-24'), task('b', '2026-12-24'), task('c', '2026-12-26'), task('d', null)]
    expect(summary(groupByDay(tasks, 'dueDate'))).toEqual([
      ['2026-12-24', 'ab'],
      ['2026-12-26', 'c'],
      [null, 'd'],
    ])
  })

  it('usa o dia local da conclusão', () => {
    const morning = new Date(2026, 11, 24, 0, 30).toISOString()
    const night = new Date(2026, 11, 24, 23, 30).toISOString()
    const tasks = [task('a', '2026-12-01', night), task('b', null, morning)]
    expect(summary(groupByDay(tasks, 'completedAt'))).toEqual([['2026-12-24', 'ab']])
  })
})
