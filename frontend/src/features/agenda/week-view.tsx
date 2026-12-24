import { useEffect, useRef } from 'react'
import { addMinutes, format, isSameDay, startOfDay } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { time } from '@/lib/format'
import { appointmentTypeLabel } from '@/lib/labels'
import type { Appointment } from '@/lib/types'
import { cn } from '@/lib/utils'
import { layoutDay, weekDays, weekdayShort, type Placed } from './layout'

const hourHeight = 52
const slotMinutes = 30
/** Altura de uma linha de texto do evento. Só entram as linhas que cabem inteiras. */
const lineHeight = 15
const firstVisibleHour = 7
const hours = Array.from({ length: 24 }, (_, hour) => hour)
const slots = Array.from({ length: (24 * 60) / slotMinutes }, (_, index) => index * slotMinutes)
const toPixels = (minutes: number) => (minutes / 60) * hourHeight
const columns = 'grid grid-cols-[3.25rem_repeat(7,minmax(0,1fr))]'

export function WeekView({
  day,
  now,
  appointments,
  onOpen,
  onCreate,
  onSelectDay,
}: {
  day: Date
  now: Date
  appointments: Appointment[]
  onOpen: (id: string) => void
  onCreate: (startsAt: Date) => void
  onSelectDay: (day: Date) => void
}) {
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    scroller.current?.scrollTo({ top: toPixels(firstVisibleHour * 60) - 12 })
  }, [])
  const days = weekDays(day)

  return (
    <div
      ref={scroller}
      className="h-[calc(100dvh-15rem)] min-h-112 overflow-y-auto border-t-2 border-b border-t-foreground bg-card"
    >
      <div className={cn(columns, 'sticky top-0 z-20 border-b bg-card')}>
        <span />
        {days.map((date) => (
          <button
            key={date.toISOString()}
            type="button"
            aria-label={`Ver ${format(date, "EEEE, d 'de' MMMM", { locale: ptBR })}`}
            aria-current={isSameDay(date, now) ? 'date' : undefined}
            onClick={() => onSelectDay(date)}
            className={cn(
              'flex items-baseline gap-1.5 border-l px-2 py-2 hover:bg-accent',
              isSameDay(date, now) && 'bg-brand text-brand-foreground hover:bg-brand',
            )}
          >
            <span className="poster text-[2rem]">{format(date, 'd')}</span>
            <span className="text-sm">{weekdayShort(date)}</span>
          </button>
        ))}
      </div>

      <div className={cn(columns, 'relative')} style={{ height: 24 * hourHeight }}>
        <div aria-hidden className="tabular relative text-right text-xs text-muted-foreground">
          {hours.slice(1).map((hour) => (
            <span
              key={hour}
              className="absolute right-2 -translate-y-1/2"
              style={{ top: toPixels(hour * 60) }}
            >
              {String(hour).padStart(2, '0')}:00
            </span>
          ))}
        </div>
        {days.map((date) => (
          <DayColumn
            key={date.toISOString()}
            date={date}
            now={now}
            placed={layoutDay(appointments, date)}
            onOpen={onOpen}
            onCreate={onCreate}
          />
        ))}
      </div>
    </div>
  )
}

function DayColumn({
  date,
  now,
  placed,
  onOpen,
  onCreate,
}: {
  date: Date
  now: Date
  placed: Placed[]
  onOpen: (id: string) => void
  onCreate: (startsAt: Date) => void
}) {
  const today = isSameDay(date, now)
  const nowTop = toPixels(now.getHours() * 60 + now.getMinutes())
  return (
    <div className="relative border-l">
      {/* Atalho de mouse. Pelo teclado, o caminho é o botão "Novo compromisso". */}
      <div aria-hidden>
        {slots.map((minutes) => (
          <button
            key={minutes}
            type="button"
            tabIndex={-1}
            onClick={() => onCreate(addMinutes(startOfDay(date), minutes))}
            className={cn('block w-full hover:bg-brand-soft', minutes % 60 === 0 && minutes > 0 && 'border-t')}
            style={{ height: toPixels(slotMinutes) }}
          />
        ))}
      </div>
      {today && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 h-0.5 bg-foreground"
          style={{ top: nowTop }}
        />
      )}
      {placed.map((item) => (
        <EventBlock key={item.appointment.id} item={item} now={now} onOpen={onOpen} />
      ))}
      {today && (
        <span
          aria-hidden
          className="pointer-events-none absolute -left-1.5 z-10 size-3 -translate-y-1/2 rounded-full border-2 border-foreground bg-brand"
          style={{ top: nowTop + 1 }}
        />
      )}
    </div>
  )
}

function EventBlock({
  item: { appointment, start, end, column, columns: total },
  now,
  onOpen,
}: {
  item: Placed
  now: Date
  onOpen: (id: string) => void
}) {
  const past = new Date(appointment.endsAt) < now
  const current = !past && new Date(appointment.startsAt) <= now
  const span = `${time(appointment.startsAt)} às ${time(appointment.endsAt)}`
  const height = toPixels(end - start) - 2
  const details = [
    appointmentTypeLabel[appointment.type],
    appointment.customer?.name,
    appointment.location,
  ].filter(Boolean)
  return (
    <button
      type="button"
      title={[appointment.title, span, ...details].join('\n')}
      aria-label={[appointment.title, span, ...details].join(', ')}
      onClick={() => onOpen(appointment.id)}
      className={cn(
        'absolute overflow-hidden rounded-sm border border-input bg-secondary px-1.5 py-0.5 text-left text-xs leading-tight hover:z-10 hover:border-foreground focus-visible:z-10',
        past && 'border-border bg-muted text-muted-foreground',
        current && 'border-brand bg-brand text-brand-foreground',
      )}
      style={{
        top: toPixels(start) + 1,
        height,
        left: `calc(${(column / total) * 100}% + 1px)`,
        width: `calc(${100 / total}% - 3px)`,
      }}
    >
      <span className="block truncate font-bold">{appointment.title}</span>
      {[span, ...details].slice(0, Math.floor((height - 6) / lineHeight) - 1).map((line) => (
        <span key={line} className="tabular block truncate">
          {line}
        </span>
      ))}
    </button>
  )
}
