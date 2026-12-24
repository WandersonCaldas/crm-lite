import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { startOfDay, subDays } from 'date-fns'
import { Plus } from 'lucide-react'
import { ListSkeleton, LoadError, Panel } from '@/components/page'
import { Button } from '@/components/ui/button'
import { AppointmentForm } from '@/features/agenda/appointment-form'
import { TaskForm } from '@/features/tasks/task-form'
import { TaskRow } from '@/features/tasks/task-row'
import { api } from '@/lib/api'
import { dateTime } from '@/lib/format'
import { appointmentTypeLabel } from '@/lib/labels'
import type { Appointment, Opportunity, Task, TaskPage } from '@/lib/types'
import { cn } from '@/lib/utils'

/**
 * Próximos primeiro, depois os passados, do mais recente ao mais antigo.
 * A API aceita até 100 dias por consulta; sem período, devolve de hoje em diante.
 */
async function loadAppointments(opportunityId: string) {
  const now = new Date()
  const today = startOfDay(now)
  const [recent, next] = await Promise.all([
    api.get<Appointment[]>('/appointments', {
      opportunityId,
      from: subDays(today, 90).toISOString(),
      to: today.toISOString(),
    }),
    api.get<Appointment[]>('/appointments', { opportunityId }),
  ])
  const unique = [...new Map([...recent, ...next].map((item) => [item.id, item])).values()]
  const isOver = ({ endsAt }: Appointment) => new Date(endsAt) < now
  return {
    upcoming: unique.filter((item) => !isOver(item)),
    past: unique.filter(isOver).reverse(),
  }
}

/** Item em edição; `null` cria um novo e `undefined` mantém o formulário fechado. */
type Editing<T> = T | null | undefined

const linksOf = ({ id, title, customer }: Opportunity) => ({ customer, opportunity: { id, name: title } })

export function LinkedTasks({ opportunity }: { opportunity: Opportunity }) {
  const [editing, setEditing] = useState<Editing<Task>>()
  const params = { opportunityId: opportunity.id, pageSize: 100 }
  const { data, error, refetch } = useQuery({
    queryKey: ['tasks', params],
    queryFn: () => api.get<TaskPage>('/tasks', params),
  })
  return (
    <Panel
      title="Tarefas"
      action={
        <Button variant="ghost" size="sm" aria-label="Criar tarefa" onClick={() => setEditing(null)}>
          <Plus /> Criar
        </Button>
      }
    >
      {data ? (
        data.items.length ? (
          <ul className="divide-y">
            {data.items.map((task) => (
              <TaskRow key={task.id} task={task} onEdit={setEditing} hideLink />
            ))}
          </ul>
        ) : (
          <p className="px-4 py-4 text-sm text-muted-foreground">
            Nenhuma tarefa. Crie uma para não perder o próximo passo.
          </p>
        )
      ) : error ? (
        <LoadError error={error} retry={refetch} />
      ) : (
        <ListSkeleton rows={2} />
      )}
      <TaskForm
        open={editing !== undefined}
        onOpenChange={(open) => !open && setEditing(undefined)}
        task={editing ?? undefined}
        defaults={linksOf(opportunity)}
      />
    </Panel>
  )
}

export function LinkedAppointments({ opportunity }: { opportunity: Opportunity }) {
  const [editing, setEditing] = useState<Editing<Appointment>>()
  const { data, error, refetch } = useQuery({
    queryKey: ['appointments', 'linked', opportunity.id],
    queryFn: () => loadAppointments(opportunity.id),
  })
  const appointments = data ? [...data.upcoming, ...data.past] : []
  return (
    <Panel
      title="Compromissos"
      action={
        <Button variant="ghost" size="sm" aria-label="Marcar compromisso" onClick={() => setEditing(null)}>
          <Plus /> Marcar
        </Button>
      }
    >
      {data ? (
        appointments.length ? (
          <ul className="divide-y">
            {appointments.map((appointment) => (
              <li key={appointment.id}>
                <button
                  type="button"
                  onClick={() => setEditing(appointment)}
                  className={cn(
                    'block w-full px-4 py-2.5 text-left hover:bg-accent/50',
                    data.past.includes(appointment) && 'text-muted-foreground',
                  )}
                >
                  <span className="block font-semibold break-words">{appointment.title}</span>
                  <span className="tabular text-sm text-muted-foreground">
                    {appointmentTypeLabel[appointment.type]}, {dateTime(appointment.startsAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-4 text-sm text-muted-foreground">Nenhum compromisso marcado.</p>
        )
      ) : error ? (
        <LoadError error={error} retry={refetch} />
      ) : (
        <ListSkeleton rows={2} />
      )}
      <AppointmentForm
        open={editing !== undefined}
        onOpenChange={(open) => !open && setEditing(undefined)}
        appointment={editing ?? undefined}
        defaults={linksOf(opportunity)}
      />
    </Panel>
  )
}
