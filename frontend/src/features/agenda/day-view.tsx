import { format, isSameDay } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Empty, ListSkeleton, Panel } from '@/components/page'
import { Button } from '@/components/ui/button'
import { plural, time } from '@/lib/format'
import { appointmentTypeLabel } from '@/lib/labels'
import type { Appointment } from '@/lib/types'
import { cn } from '@/lib/utils'
import { onDay, weekDays, weekdayShort } from './layout'

/** Lista de um dia, com a semana no topo para trocar de dia. */
export function DayView({
  day,
  now,
  appointments,
  loading,
  onOpen,
  onCreate,
  onSelectDay,
}: {
  day: Date
  now: Date
  appointments: Appointment[]
  loading: boolean
  onOpen: (id: string) => void
  onCreate: () => void
  onSelectDay: (day: Date) => void
}) {
  const events = onDay(appointments, day)
  return (
    <Panel>
      <div className="grid grid-cols-7 border-b" role="group" aria-label="Dias da semana">
        {weekDays(day).map((date) => {
          const count = onDay(appointments, date).length
          const selected = isSameDay(date, day)
          return (
            <button
              key={date.toISOString()}
              type="button"
              aria-pressed={selected}
              aria-current={isSameDay(date, now) ? 'date' : undefined}
              aria-label={`${format(date, "EEEE, d 'de' MMMM", { locale: ptBR })}, ${plural(count, 'compromisso', 'compromissos')}`}
              onClick={() => onSelectDay(date)}
              className={cn(
                'flex min-w-0 flex-col items-center gap-1 py-2 hover:bg-accent',
                selected && 'bg-brand text-brand-foreground hover:bg-brand',
              )}
            >
              <span className={cn('text-xs', isSameDay(date, now) && 'font-bold underline underline-offset-2')}>
                {isSameDay(date, now) ? 'hoje' : weekdayShort(date)}
              </span>
              <span className="poster text-2xl">{format(date, 'd')}</span>
              <span aria-hidden className="tabular h-4 text-xs">
                {count > 0 && count}
              </span>
            </button>
          )
        })}
      </div>
      {loading ? (
        <ListSkeleton rows={4} />
      ) : events.length === 0 ? (
        <Empty
          title="Nada marcado neste dia"
          action={
            <Button variant="outline" onClick={onCreate}>
              Marcar compromisso
            </Button>
          }
        />
      ) : (
        <ul className="divide-y">
          {events.map((appointment) => {
            const past = new Date(appointment.endsAt) < now
            const current = !past && new Date(appointment.startsAt) <= now
            const details = [
              appointmentTypeLabel[appointment.type],
              appointment.customer?.name,
              appointment.location,
              appointment.owner?.name,
            ].filter(Boolean)
            return (
              <li key={appointment.id}>
                <button
                  type="button"
                  onClick={() => onOpen(appointment.id)}
                  className={cn(
                    'flex w-full gap-4 px-4 py-3 text-left hover:bg-accent/50',
                    current && 'bg-brand-soft hover:bg-brand-soft',
                  )}
                >
                  <span className="tabular w-12 shrink-0">
                    <span className="block font-bold">{time(appointment.startsAt)}</span>
                    <span className="block text-sm text-muted-foreground">{time(appointment.endsAt)}</span>
                  </span>
                  <span className={cn('min-w-0 flex-1', past && 'text-muted-foreground')}>
                    <span className="block font-semibold break-words">{appointment.title}</span>
                    <span className="block text-sm break-words text-muted-foreground">
                      {current && <strong className="text-foreground">Agora. </strong>}
                      {details.join(', ')}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
