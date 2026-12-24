import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { due, isPast, time } from '@/lib/format'
import type { Appointment, Task } from '@/lib/types'
import { cn } from '@/lib/utils'
import { findNextStep } from './find-next-step'

/** Uma linha só: o que ficou combinado e para quando. */
export function NextStep({
  tasks,
  appointments = [],
  onTask,
  onAppointment,
}: {
  tasks?: Task[]
  appointments?: Appointment[]
  onTask: (task: Task | 'new') => void
  onAppointment?: (appointment: Appointment) => void
}) {
  if (!tasks) return null
  const step = findNextStep(tasks, appointments)

  if (!step)
    return (
      <div className="flex items-center justify-between gap-3 border-t-2 border-foreground pt-2">
        <p className="font-semibold">Nenhum próximo passo</p>
        <Button variant="ghost" className="-mr-3" onClick={() => onTask('new')}>
          <Plus /> Criar tarefa
        </Button>
      </div>
    )

  const isTask = 'task' in step
  const { title } = isTask ? step.task : step.appointment
  const late = isTask && !!step.when && isPast(step.when)
  const when = !step.when
    ? 'sem prazo'
    : isTask
      ? `${late ? 'venceu ' : ''}${due(step.when)}`
      : `${due(step.when)}, ${time(step.when)}`
  return (
    <button
      type="button"
      onClick={() => (isTask ? onTask(step.task) : onAppointment?.(step.appointment))}
      className="group block w-full border-t-2 border-foreground pt-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <span className="flex justify-between gap-3 text-sm">
        <span className="text-muted-foreground">Próximo passo</span>
        <span className={cn('tabular', late ? 'font-bold text-danger' : 'text-muted-foreground')}>{when}</span>
      </span>
      <span className="mt-0.5 block text-lg leading-snug font-bold break-words underline-offset-4 group-hover:underline">
        {title}
      </span>
    </button>
  )
}
