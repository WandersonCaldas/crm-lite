import { describe, expect, it } from 'vitest'
import type { Appointment, Task } from '@/lib/types'
import { findNextStep } from './find-next-step'

const task = (id: string, dueDate: string | null) => ({ id, dueDate }) as Task
const visit = (startsAt: Date) => ({ id: 'visita', startsAt: startsAt.toISOString() }) as Appointment

describe('findNextStep', () => {
  it('compara o prazo da tarefa e o compromisso no fuso local', () => {
    const late = visit(new Date(2026, 0, 10, 23, 30))
    const next = task('a', '2026-01-11')
    expect(findNextStep([next], [late])).toEqual({ appointment: late, when: late.startsAt })
  })

  it('deixa tarefa sem prazo por último', () => {
    const undated = task('a', null)
    const dated = task('b', '2026-01-11')
    expect(findNextStep([undated, dated], [])).toEqual({ task: dated, when: dated.dueDate })
    expect(findNextStep([undated], [])).toEqual({ task: undated, when: null })
  })

  it('devolve null quando nada foi combinado', () => {
    expect(findNextStep([], [])).toBeNull()
  })
})
