import { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { MapPin } from 'lucide-react'
import { Link } from 'react-router'
import { OwnerFilter } from '@/components/form'
import { PosterMoney } from '@/components/money'
import { MonthBars } from '@/components/month-bars'
import { Empty, LoadError, Page, Panel, Tag } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { AppointmentForm } from '@/features/agenda/appointment-form'
import { TaskForm } from '@/features/tasks/task-form'
import { TaskRow } from '@/features/tasks/task-row'
import { api } from '@/lib/api'
import { ago, due, isPast, money, percent, plural, time } from '@/lib/format'
import { useFilters } from '@/lib/hooks'
import { interactionTypeLabel } from '@/lib/labels'
import { useMe } from '@/lib/query'
import type { Appointment, Dashboard, Task } from '@/lib/types'
import { cn } from '@/lib/utils'
import { FunnelBand } from './funnel-band'

export default function TodayPage() {
  const { data: me } = useMe()
  const { filters, setFilter } = useFilters(['responsavel'])
  const query = useQuery({
    queryKey: ['dashboard', filters.responsavel],
    queryFn: () => api.get<Dashboard>('/dashboard', { ownerId: filters.responsavel }),
    placeholderData: (previous) => previous,
  })
  const today = new Date()

  return (
    <Page
      title={`Olá, ${me?.name.split(' ')[0] ?? ''}`}
      documentTitle="Hoje"
      description={
        <span className="first-letter:uppercase inline-block">
          {format(today, "EEEE, d 'de' MMMM", { locale: ptBR })}
        </span>
      }
      actions={<OwnerFilter value={filters.responsavel} onChange={(value) => setFilter('responsavel', value)} />}
    >
      {query.isError ? (
        <LoadError error={query.error} retry={() => query.refetch()} />
      ) : query.data ? (
        <Content data={query.data} />
      ) : (
        <div className="grid grid-cols-1 gap-4" aria-busy="true" aria-label="Carregando">
          <Skeleton className="h-52" />
          <Skeleton className="h-72" />
        </div>
      )}
    </Page>
  )
}

function Content({ data }: { data: Dashboard }) {
  const [task, setTask] = useState<Task | null>(null)
  const [appointment, setAppointment] = useState<Appointment | null>(null)
  const now = new Date()
  const month = format(now, 'yyyy-MM')
  const monthName = format(now, 'MMMM', { locale: ptBR })

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <section
        aria-label={`Resultado de ${monthName}`}
        className="grid gap-x-12 gap-y-7 rounded-md bg-brand p-5 text-brand-foreground sm:p-7 lg:col-span-12 lg:grid-cols-[1fr_1.1fr]"
      >
        <div className="flex flex-col justify-between gap-5">
          <h2 className="text-lg font-bold">Vendas fechadas em {monthName}</h2>
          <PosterMoney
            value={data.wonValueMonth}
            className="text-[clamp(3.25rem,16vw,5.5rem)] lg:text-[clamp(4rem,8.4vw,7rem)]"
          />
          <p className="font-medium">
            {plural(data.wonCountMonth, 'venda', 'vendas')}. {comparison(data)}
          </p>
        </div>
        <MonthBars data={data.wonByMonth} highlight={month} onBrand />
      </section>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 px-1 py-3 lg:col-span-12 lg:grid-cols-4 lg:divide-x lg:divide-input/50 lg:py-4">
        <Figure label="Previsão do funil" hint="ponderada pela chance de cada etapa">
          {money(data.weightedForecast)}
        </Figure>
        <Figure label="Conversão" hint="ganhas entre as fechadas em 90 dias">
          {percent(data.conversionRate)}
        </Figure>
        <Figure label="Ticket médio" hint="vendas de 90 dias">
          {data.averageTicket === null ? 'sem dados' : money(data.averageTicket)}
        </Figure>
        <Figure label="Leads novos no mês" hint={`${data.newLeadsPrevMonth} no mês passado`}>
          {data.newLeadsMonth}
        </Figure>
      </dl>

      <Panel
        title="Para fazer agora"
        className="self-start lg:col-span-7"
        action={<PanelLink to="/app/tarefas">Tarefas</PanelLink>}
      >
        {data.todayAppointments.length + data.todayTasks.length === 0 ? (
          <Empty
            title="Dia livre"
            action={
              <Button asChild variant="outline">
                <Link to="/app/tarefas?novo=1">Criar tarefa</Link>
              </Button>
            }
          >
            Nenhum compromisso ou tarefa para hoje. Bom momento para retomar um negócio parado.
          </Empty>
        ) : (
          <>
            {data.todayAppointments.length > 0 && (
              <ul className="divide-y border-b">
                {data.todayAppointments.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setAppointment(item)}
                      className={cn(
                        'flex w-full items-baseline gap-4 px-4 py-3 text-left hover:bg-accent',
                        new Date(item.endsAt) < now && 'text-muted-foreground',
                      )}
                    >
                      <span className="poster tabular w-14 shrink-0 text-2xl">{time(item.startsAt)}</span>
                      <span className="min-w-0">
                        <span className="block font-semibold">{item.title}</span>
                        <span className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                          {item.customer?.name}
                          {item.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3.5" aria-hidden /> {item.location}
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <ul className="divide-y">
              {data.todayTasks.map((item) => (
                <TaskRow key={item.id} task={item} onEdit={setTask} />
              ))}
            </ul>
          </>
        )}
      </Panel>

      <div className="grid grid-cols-1 content-start gap-4 lg:col-span-5">
        <Panel
          title="Perto de fechar"
                 action={<PanelLink to="/app/funil">Funil</PanelLink>}
        >
          {data.closingSoon.length === 0 ? (
            <Empty title="Nenhuma previsão próxima">
              Informe a previsão de fechamento nas oportunidades para vê-las aqui.
            </Empty>
          ) : (
            <ul className="divide-y">
              {data.closingSoon.map((item) => (
                <DealRow
                  key={item.id}
                  id={item.id}
                  title={item.title}
                  value={item.value}
                  detail={
                    <>
                      <Tag color={item.stage.color}>{item.stage.name}</Tag>
                      {item.expectedCloseDate && (
                        <span className={cn(isPast(item.expectedCloseDate) && 'font-medium text-danger')}>
                          {isPast(item.expectedCloseDate) ? 'previsão venceu ' : 'previsão '}
                          {due(item.expectedCloseDate)}
                        </span>
                      )}
                    </>
                  }
                />
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Negócios parados">
          {data.stale.length === 0 ? (
            <Empty title="Nada esquecido">Todo negócio em aberto teve movimento nos últimos 14 dias.</Empty>
          ) : (
            <ul className="divide-y">
              {data.stale.map((item) => (
                <DealRow
                  key={item.id}
                  id={item.id}
                  title={item.title}
                  value={item.value}
                  detail={
                    <>
                      <span>{item.customer.name}</span>
                      <span className="text-warning">{item.daysIdle} dias sem contato</span>
                    </>
                  }
                />
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <section className="px-1 pt-4 pb-3 lg:col-span-12">
        <h2 className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="text-lg font-bold">Em aberto no funil</span>
          <span className="tabular font-semibold">
            {money(data.openValue)}
            <span className="font-normal text-muted-foreground">
              {' '}
              em {plural(data.openCount, 'negócio', 'negócios')}
            </span>
          </span>
        </h2>
        <FunnelBand funnel={data.funnel} />
      </section>

      <Panel title="Últimas interações" className="lg:col-span-12">
        {data.recentInteractions.length === 0 ? (
          <Empty title="Nenhuma interação registrada">
            Anote ligações, visitas e mensagens na página do cliente ou do lead.
          </Empty>
        ) : (
          <ul className="grid lg:grid-cols-2 lg:gap-x-8 lg:px-4">
            {data.recentInteractions.map((item) => {
              const target = item.opportunity
                ? { to: `/app/oportunidades/${item.opportunity.id}`, name: item.opportunity.name }
                : item.customer
                  ? { to: `/app/clientes/${item.customer.id}`, name: item.customer.name }
                  : item.lead && { to: `/app/leads/${item.lead.id}`, name: item.lead.name }
              return (
                <li key={item.id} className="border-b px-4 py-3 last:border-b-0 lg:px-0 lg:nth-last-2:border-b-0">
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    {target && (
                      <Link to={target.to} className="font-semibold hover:underline">
                        {target.name}
                      </Link>
                    )}
                    <span className="text-sm text-muted-foreground">
                      {interactionTypeLabel[item.type]}, {ago(item.occurredAt)}
                    </span>
                  </p>
                  <p className="line-clamp-2 text-sm">{item.content}</p>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>

      {task && <TaskForm key={task.id} open task={task} onOpenChange={() => setTask(null)} />}
      {appointment && (
        <AppointmentForm
          key={appointment.id}
          open
          appointment={appointment}
          onOpenChange={() => setAppointment(null)}
        />
      )}
    </div>
  )
}

function comparison({ wonValueMonth, wonValuePrevMonth }: Dashboard) {
  if (wonValuePrevMonth === 0) return 'No mês passado não houve vendas.'
  const diff = wonValueMonth - wonValuePrevMonth
  if (diff >= 0) return `${money(diff)} a mais que no mês passado inteiro.`
  return `Faltam ${money(-diff)} para igualar o mês passado.`
}

function Figure({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex flex-col-reverse justify-end gap-1 not-first:lg:pl-6">
      <dt className="text-sm">
        <span className="font-semibold">{label}</span>
        <span className="block text-muted-foreground">{hint}</span>
      </dt>
      <dd className="poster tabular text-[1.875rem] whitespace-nowrap sm:text-[2.125rem]">{children}</dd>
    </div>
  )
}

function PanelLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="-my-2 py-3 text-sm font-semibold text-link hover:underline">
      {children}
    </Link>
  )
}

function DealRow({ id, title, value, detail }: { id: string; title: string; value: number; detail: ReactNode }) {
  return (
    <li>
      <Link
        to={`/app/oportunidades/${id}`}
        className="flex items-baseline justify-between gap-4 px-4 py-3 hover:bg-accent"
      >
        <span className="min-w-0">
          <span className="block truncate font-semibold">{title}</span>
          <span className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">{detail}</span>
        </span>
        <span className="tabular font-semibold whitespace-nowrap">{money(value)}</span>
      </Link>
    </li>
  )
}
