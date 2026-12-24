import { type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { endOfMonth, endOfYear, startOfMonth, startOfYear, subMonths, subYears } from 'date-fns'
import { Download } from 'lucide-react'
import { Link } from 'react-router'
import { FilterSelect, OwnerFilter } from '@/components/form'
import { PosterMoney } from '@/components/money'
import { MonthBars } from '@/components/month-bars'
import { Empty, LoadError, Page, Panel } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { api, toQuery } from '@/lib/api'
import { date, money, percent, plural, toDateInput } from '@/lib/format'
import { useFilters } from '@/lib/hooks'
import { sourceLabel } from '@/lib/labels'
import type { SalesReport } from '@/lib/types'
import { cn } from '@/lib/utils'

const periods = [
  { value: 'mes', label: 'Este mês' },
  { value: 'mes-passado', label: 'Mês passado' },
  { value: 'trimestre', label: 'Últimos 3 meses' },
  { value: 'ano', label: 'Este ano' },
  { value: 'ano-passado', label: 'Ano passado' },
  { value: 'personalizado', label: 'Escolher datas' },
]

function range(period: string, now = new Date()): [Date, Date] {
  switch (period) {
    case 'mes':
      return [startOfMonth(now), endOfMonth(now)]
    case 'mes-passado':
      return [startOfMonth(subMonths(now, 1)), endOfMonth(subMonths(now, 1))]
    case 'ano':
      return [startOfYear(now), endOfYear(now)]
    case 'ano-passado':
      return [startOfYear(subYears(now, 1)), endOfYear(subYears(now, 1))]
    default:
      return [startOfMonth(subMonths(now, 2)), endOfMonth(now)]
  }
}

export default function ReportsPage() {
  const { filters, setFilter } = useFilters(['periodo', 'de', 'ate', 'responsavel'])
  const period = filters.periodo || 'trimestre'
  const [start, end] = range(period)
  const custom = period === 'personalizado'
  const from = (custom && filters.de) || toDateInput(start)
  const to = (custom && filters.ate) || toDateInput(end)
  const params = { from, to, ownerId: filters.responsavel }
  const query = useQuery({
    queryKey: ['reports', 'sales', params],
    queryFn: () => api.get<SalesReport>('/reports/sales', params),
    placeholderData: (previous) => previous,
  })

  return (
    <Page
      title="Relatórios"
      description={`Vendas de ${date(from)} a ${date(to)}`}
      actions={
        <Button asChild variant="outline">
          <a href={`/api/reports/sales/export${toQuery(params)}`} download>
            <Download /> Exportar CSV
          </a>
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <FilterSelect
          label="Período"
          value={period}
          onChange={(value) => setFilter('periodo', value)}
          options={periods}
          all="Padrão"
        />
        {custom && (
          <div className="flex items-center gap-2">
            <Input
              type="date"
              aria-label="Data inicial"
              className="w-auto bg-card"
              value={from}
              max={to}
              onChange={(event) => setFilter('de', event.target.value)}
            />
            <span>a</span>
            <Input
              type="date"
              aria-label="Data final"
              className="w-auto bg-card"
              value={to}
              min={from}
              onChange={(event) => setFilter('ate', event.target.value)}
            />
          </div>
        )}
        <OwnerFilter value={filters.responsavel} onChange={(value) => setFilter('responsavel', value)} />
      </div>
      {query.isError ? (
        <LoadError error={query.error} retry={() => query.refetch()} />
      ) : query.data ? (
        <Report data={query.data} />
      ) : (
        <Skeleton className="h-96" aria-label="Carregando" />
      )}
    </Page>
  )
}

function Report({ data }: { data: SalesReport }) {
  const closed = data.wonCount + data.lostCount
  if (closed + data.createdCount === 0)
    return (
      <Panel>
        <Empty
          title="Nenhum movimento no período"
          action={
            <Button asChild variant="outline">
              <Link to="/app/funil">Abrir o funil</Link>
            </Button>
          }
        >
          Os números aparecem quando oportunidades são criadas, ganhas ou perdidas. Experimente um período maior.
        </Empty>
      </Panel>
    )

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <Panel className="lg:col-span-12">
        <div className="grid gap-x-10 gap-y-5 p-5 lg:grid-cols-[auto_1fr] lg:items-center">
          <div>
            <h2 className="font-bold">Vendido</h2>
            <PosterMoney value={data.wonValue} className="mt-2 text-[clamp(2.75rem,12vw,4.5rem)]" />
            <p className="mt-2 text-muted-foreground">{plural(data.wonCount, 'venda ganha', 'vendas ganhas')}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t pt-5 sm:grid-cols-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <Metric label="Conversão">{percent(data.winRate)}</Metric>
            <Metric label="Ticket médio">
              {data.averageTicket === null ? 'sem dados' : money(data.averageTicket)}
            </Metric>
            <Metric label="Ciclo de venda">
              {data.averageCycleDays === null
                ? 'sem dados'
                : plural(Math.round(data.averageCycleDays), 'dia', 'dias')}
            </Metric>
            <Metric label="Perdido" note={plural(data.lostCount, 'oportunidade', 'oportunidades')}>
              {money(data.lostValue)}
            </Metric>
            <Metric label="Criado no período" note={plural(data.createdCount, 'oportunidade', 'oportunidades')}>
              {money(data.createdValue)}
            </Metric>
          </dl>
        </div>
      </Panel>

      {data.byMonth.length > 1 && (
        <Panel title="Vendas por mês" className="lg:col-span-7">
          <div className="p-4">
            <MonthBars
              data={data.byMonth.map((item) => ({
                month: item.month,
                value: item.wonValue,
                count: item.wonCount,
              }))}
            />
          </div>
        </Panel>
      )}

      <Panel title="Por que perdemos" className={data.byMonth.length > 1 ? 'lg:col-span-5' : 'lg:col-span-12'}>
        {data.lostReasons.length === 0 ? (
          <Empty title="Nenhuma perda no período" />
        ) : (
          <Bars
            rows={data.lostReasons.map((item) => ({
              key: item.reason,
              label: item.reason,
              amount: item.value,
              value: money(item.value),
              note: plural(item.count, 'perda', 'perdas'),
            }))}
          />
        )}
      </Panel>

      <Panel title="Desempenho da equipe" className="lg:col-span-12">
        <div className="hidden sm:block">
          <table className="w-full text-left">
            <thead className="text-sm text-muted-foreground">
              <tr className="border-b [&>th]:px-4 [&>th]:py-2.5 [&>th]:font-medium">
                <th scope="col">Responsável</th>
                <th scope="col" className="text-right">Vendido</th>
                <th scope="col" className="text-right">Ganhas</th>
                <th scope="col" className="text-right">Perdidas</th>
                <th scope="col" className="text-right">Conversão</th>
                <th scope="col" className="text-right">Em aberto hoje</th>
              </tr>
            </thead>
            <tbody className="tabular divide-y">
              {data.byOwner.map((row) => (
                <tr key={row.owner.id} className="[&>td]:px-4 [&>td]:py-3 [&>td]:text-right">
                  <th scope="row" className="px-4 py-3 font-semibold">{row.owner.name}</th>
                  <td className="font-semibold">{money(row.wonValue)}</td>
                  <td>{row.wonCount}</td>
                  <td>{row.lostCount}</td>
                  <td>{row.winRate === null ? '' : percent(row.winRate)}</td>
                  <td>{money(row.openValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="divide-y sm:hidden">
          {data.byOwner.map((row) => (
            <li key={row.owner.id} className="px-4 py-3">
              <p className="flex justify-between gap-3 font-semibold">
                {row.owner.name} <span className="tabular">{money(row.wonValue)}</span>
              </p>
              <p className="text-sm text-muted-foreground">
                {plural(row.wonCount, 'ganha', 'ganhas')}, {plural(row.lostCount, 'perdida', 'perdidas')}
                {row.winRate !== null && `, conversão ${percent(row.winRate)}`}
              </p>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="De onde vêm os leads" className="lg:col-span-6">
        {data.bySource.length === 0 ? (
          <Empty title="Nenhum lead no período" />
        ) : (
          <Bars
            rows={data.bySource.map((item) => ({
              key: item.source,
              label: sourceLabel[item.source],
              amount: item.leads,
              value: plural(item.leads, 'lead', 'leads'),
              note: [
                item.converted > 0 && plural(item.converted, 'convertido', 'convertidos'),
                item.wonValue > 0 ? `${money(item.wonValue)} em vendas` : 'nenhuma venda',
              ]
                .filter(Boolean)
                .join(', '),
            }))}
          />
        )}
      </Panel>

      <Panel title="Clientes que mais compraram" className="lg:col-span-6">
        {data.topCustomers.length === 0 ? (
          <Empty title="Nenhuma venda no período" />
        ) : (
          <ol className="divide-y">
            {data.topCustomers.map((item) => (
              <li key={item.customer.id}>
                <Link
                  to={`/app/clientes/${item.customer.id}`}
                  className="flex items-baseline justify-between gap-4 px-4 py-3 hover:bg-accent"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{item.customer.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {plural(item.wonCount, 'compra', 'compras')}
                    </span>
                  </span>
                  <span className="tabular font-semibold">{money(item.wonValue)}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  )
}

function Metric({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="poster tabular mt-1 text-[1.625rem]">{children}</dd>
      {note && <dd className="mt-1 text-sm text-muted-foreground">{note}</dd>}
    </div>
  )
}

function Bars({
  rows,
  className,
}: {
  rows: { key: string; label: string; amount: number; value: string; note: string }[]
  className?: string
}) {
  const max = Math.max(...rows.map((row) => row.amount), 1)
  return (
    <ul className={cn('grid gap-4 p-4', className)}>
      {rows.map((row) => (
        <li key={row.key}>
          <p className="flex justify-between gap-3">
            <span className="min-w-0 truncate font-semibold">{row.label}</span>
            <span className="tabular whitespace-nowrap">{row.value}</span>
          </p>
          <div aria-hidden className="my-1 h-2.5 rounded-r-[3px] bg-bar" style={{ width: `${(row.amount / max) * 100}%` }} />
          <p className="tabular text-sm text-muted-foreground">{row.note}</p>
        </li>
      ))}
    </ul>
  )
}
