import { format, isSameDay, isSameMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { plural, time } from '@/lib/format'
import type { Appointment } from '@/lib/types'
import { cn } from '@/lib/utils'
import { monthDays, onDay, weekDays, weekdayShort } from './layout'

const maxEvents = 3

export function MonthView({
  day,
  now,
  appointments,
  onOpen,
  onSelectDay,
}: {
  day: Date
  now: Date
  appointments: Appointment[]
  onOpen: (id: string) => void
  onSelectDay: (day: Date) => void
}) {
  return (
    <div className="overflow-hidden border-t-2 border-foreground bg-card">
      <div aria-hidden className="grid grid-cols-7 border-b">
        {weekDays(day).map((date) => (
          <span key={date.getDay()} className="px-2 py-1.5 text-sm text-muted-foreground">
            {weekdayShort(date)}
          </span>
        ))}
      </div>
      <ol className="-mb-px -ml-px grid grid-cols-7">
        {monthDays(day).map((date) => {
          const events = onDay(appointments, date)
          const today = isSameDay(date, now)
          return (
            <li
              key={date.toISOString()}
              className={cn(
                'relative min-h-16 min-w-0 border-b border-l p-1 md:min-h-28',
                !isSameMonth(date, day) && 'bg-muted text-muted-foreground',
              )}
            >
              <button
                type="button"
                aria-current={today ? 'date' : undefined}
                aria-label={`${format(date, "EEEE, d 'de' MMMM", { locale: ptBR })}, ${plural(events.length, 'compromisso', 'compromissos')}`}
                onClick={() => onSelectDay(date)}
                className={cn(
                  'tabular flex h-7 min-w-7 items-center rounded-sm px-1 font-semibold hover:bg-accent max-md:after:absolute max-md:after:inset-0',
                  today && 'bg-brand font-bold text-brand-foreground hover:bg-brand',
                )}
              >
                {format(date, 'd')}
              </button>
              {events.length > 0 && (
                <span aria-hidden className="tabular absolute right-1.5 bottom-1 text-sm font-bold md:hidden">
                  {events.length}
                </span>
              )}
              <ul className="mt-0.5 hidden md:block">
                {events.slice(0, maxEvents).map((appointment) => (
                  <li key={appointment.id}>
                    <button
                      type="button"
                      title={appointment.title}
                      onClick={() => onOpen(appointment.id)}
                      className={cn(
                        'block w-full truncate rounded-sm px-1 py-0.5 text-left text-xs hover:bg-accent',
                        new Date(appointment.endsAt) < now && 'text-muted-foreground',
                      )}
                    >
                      <span className="tabular">{time(appointment.startsAt)}</span>{' '}
                      <span className="font-semibold">{appointment.title}</span>
                    </button>
                  </li>
                ))}
                {events.length > maxEvents && (
                  <li>
                    <button
                      type="button"
                      onClick={() => onSelectDay(date)}
                      className="px-1 py-0.5 text-xs text-link hover:underline"
                    >
                      Mais {events.length - maxEvents}
                    </button>
                  </li>
                )}
              </ul>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
