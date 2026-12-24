import { parseISO } from 'date-fns'
import type { Appointment, Task } from '@/lib/types'

export type Step = { task: Task; when: string | null } | { appointment: Appointment; when: string }

/** O que vem primeiro entre tarefas e compromissos; tarefa sem prazo só entra se não houver data alguma. */
export function findNextStep(tasks: Task[], appointments: Appointment[]): Step | null {
  const at = ({ when }: Step) => (when ? parseISO(when).getTime() : Infinity)
  const steps: Step[] = [
    ...tasks.map((task) => ({ task, when: task.dueDate })),
    ...appointments.map((appointment) => ({ appointment, when: appointment.startsAt })),
  ]
  return steps.reduce<Step | null>((first, step) => (!first || at(step) < at(first) ? step : first), null)
}
