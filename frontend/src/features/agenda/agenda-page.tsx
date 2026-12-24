import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { addDays, addMonths, addWeeks, format, isSameDay, isSameMonth, isValid, parseISO, set } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { OwnerFilter } from '@/components/form'
import { LoadError, Page } from '@/components/page'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { due, time, toDateInput } from '@/lib/format'
import { useCreateParam, useFilters, useItemParam } from '@/lib/hooks'
import type { Appointment } from '@/lib/types'
import { AppointmentForm } from './appointment-form'
import { DayView } from './day-view'
import { useIsDesktop, useNow } from './hooks'
import { monthDays, weekDays } from './layout'
import { MonthView } from './month-view'
import { WeekView } from './week-view'

type View = 'semana' | 'mes' | 'lista'
const viewLabel: Record<View, string> = { semana: 'Semana', mes: 'Mês', lista: 'Lista' }

function resolveView(param: string, desktop: boolean): View {
  if (param === 'mes' || param === 'lista') return param
  return desktop ? 'semana' : 'lista'
}

function periodLabel(view: View, day: Date) {
  const text = (date: Date, pattern: string) => format(date, pattern, { locale: ptBR })
  if (view === 'mes') return text(day, 'MMMM yyyy')
  if (view === 'lista') return text(day, "EEE, d 'de' MMMM")
  const days = weekDays(day)
  const [first, last] = [days[0], days[6]]
  return `${text(first, isSameMonth(first, last) ? 'd' : "d 'de' MMMM")} a ${text(last, "d 'de' MMMM")}`
}

export default function AgendaPage() {
  const now = useNow()
  const desktop = useIsDesktop()
  const { filters, setFilter } = useFilters(['visao', 'data', 'responsavel'])
  const view = resolveView(filters.visao, desktop)
  const chosen = parseISO(filters.data)
  const day = isValid(chosen) ? chosen : now
  const days = view === 'mes' ? monthDays(day) : weekDays(day)

  const params = {
    from: days[0].toISOString(),
    to: addDays(days[days.length - 1], 1).toISOString(),
    ownerId: filters.responsavel,
  }
  const { data, error, refetch, isPending } = useQuery({
    queryKey: ['appointments', params],
    queryFn: () => api.get<Appointment[]>('/appointments', params),
  })
  const appointments = data ?? []

  // Só no período atual: em outra semana, o primeiro da lista não seria o próximo de verdade.
  const next = days.some((date) => isSameDay(date, now))
    ? appointments.find(({ startsAt }) => new Date(startsAt) > now)
    : undefined

  const [creating, setCreating] = useCreateParam()
  const [slot, setSlot] = useState<Date>()
  const { item, error: itemError, setItem } = useItemParam<Appointment>('appointments', data)

  const goTo = (date: Date) => setFilter('data', isSameDay(date, now) ? '' : toDateInput(date))
  const step = (amount: number) => goTo(view === 'mes' ? addMonths(day, amount) : addWeeks(day, amount))
  const [previousLabel, nextLabel] =
    view === 'mes' ? ['Mês anterior', 'Próximo mês'] : ['Semana anterior', 'Próxima semana']
  const create = (startsAt?: Date) => {
    setSlot(startsAt)
    setCreating(true)
  }
  /** Em outro dia, sugere o começo da manhã; hoje, o formulário sugere a próxima hora. */
  const suggestedStart = isSameDay(day, now) ? undefined : set(day, { hours: 9, minutes: 0 })
  const openDay = (date: Date) => {
    goTo(date)
    setFilter('visao', 'lista')
  }

  return (
    <Page
      wide
      documentTitle="Agenda"
      title={
        <span aria-live="polite" className="block text-[2.75rem] first-letter:uppercase sm:text-[4rem]">
          {periodLabel(view, day)}
        </span>
      }
      description={next && `A seguir: ${next.title}, ${due(next.startsAt)} às ${time(next.startsAt)}`}
      actions={
        <Button className="max-sm:hidden" onClick={() => create()}>
          <Plus /> Novo compromisso
        </Button>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" aria-label={previousLabel} onClick={() => step(-1)}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" onClick={() => goTo(now)}>
            Hoje
          </Button>
          <Button variant="outline" size="icon" aria-label={nextLabel} onClick={() => step(1)}>
            <ChevronRight />
          </Button>
        </div>
        <div className="contents sm:ml-auto sm:flex sm:items-center sm:gap-2">
          <div className="max-sm:order-last">
            <OwnerFilter
              value={filters.responsavel}
              onChange={(value) => setFilter('responsavel', value)}
            />
          </div>
          <div role="group" aria-label="Visão" className="ml-auto flex rounded-md border bg-card p-0.5">
            {(Object.keys(viewLabel) as View[])
              .filter((option) => desktop || option !== 'semana')
              .map((option) => (
                <Button
                  key={option}
                  variant={option === view ? 'default' : 'ghost'}
                  size="sm"
                  aria-pressed={option === view}
                  onClick={() => setFilter('visao', option)}
                >
                  {viewLabel[option]}
                </Button>
              ))}
          </div>
        </div>
      </div>

      {itemError && (
        <div className="mb-3">
          <LoadError error={itemError} />
        </div>
      )}
      {error && !data ? (
        <LoadError error={error} retry={refetch} />
      ) : view === 'semana' ? (
        <WeekView
          day={day}
          now={now}
          appointments={appointments}
          onOpen={setItem}
          onCreate={create}
          onSelectDay={openDay}
        />
      ) : view === 'mes' ? (
        <MonthView day={day} now={now} appointments={appointments} onOpen={setItem} onSelectDay={openDay} />
      ) : (
        <DayView
          day={day}
          now={now}
          appointments={appointments}
          loading={isPending}
          onOpen={setItem}
          onCreate={() => create()}
          onSelectDay={goTo}
        />
      )}

      <AppointmentForm
        open={creating}
        onOpenChange={(open) => {
          setCreating(open)
          if (!open) setSlot(undefined)
        }}
        defaults={{ startsAt: slot ?? suggestedStart }}
      />
      {item && <AppointmentForm open onOpenChange={(open) => !open && setItem(null)} appointment={item} />}
    </Page>
  )
}
