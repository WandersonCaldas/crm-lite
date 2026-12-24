import { format } from 'date-fns'
import type { Task } from '@/lib/types'

export type TaskGroup = { day: string | null; tasks: Task[] }

/** Agrupa pelo prazo (ou pela conclusão), preservando a ordem que veio da API. */
export function groupByDay(tasks: Task[], by: 'dueDate' | 'completedAt'): TaskGroup[] {
  const groups = new Map<string | null, Task[]>()
  for (const task of tasks) {
    const value = task[by]
    const day = value && by === 'completedAt' ? format(new Date(value), 'yyyy-MM-dd') : value
    const group = groups.get(day)
    if (group) group.push(task)
    else groups.set(day, [task])
  }
  return Array.from(groups, ([day, items]) => ({ day, tasks: items }))
}
