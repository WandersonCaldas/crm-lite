import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { FilterSelect, OwnerFilter } from '@/components/form'
import { Empty, ListSkeleton, LoadError, Page, Pagination, Panel, SearchInput, Tag } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api } from '@/lib/api'
import { ago, money } from '@/lib/format'
import { useCreateParam, useFilters } from '@/lib/hooks'
import { leadStatusColor, leadStatusLabel, sourceLabel, toOptions } from '@/lib/labels'
import type { Lead, LeadStatus, Paged } from '@/lib/types'
import { cn } from '@/lib/utils'
import { LeadForm } from './lead-form'
import { editableStatuses, useLeadStatus, type EditableStatus } from './use-lead-status'

type LeadPage = Paged<Lead> & { counts: Partial<Record<LeadStatus, number>> }

const pageSize = 20
const statuses = Object.keys(leadStatusLabel) as LeadStatus[]

export default function LeadsPage() {
  const navigate = useNavigate()
  const [creating, setCreating] = useCreateParam()
  const { filters, setFilter, page, setPage, clear, active } = useFilters([
    'situacao',
    'busca',
    'origem',
    'responsavel',
  ])
  const params = {
    search: filters.busca,
    status: filters.situacao,
    source: filters.origem,
    ownerId: filters.responsavel,
    page,
    pageSize,
  }
  const query = useQuery({
    queryKey: ['leads', params],
    queryFn: () => api.get<LeadPage>('/leads', params),
    placeholderData: keepPreviousData,
  })
  const leads = query.data?.items
  const counts = query.data?.counts
  const total = counts && statuses.reduce((sum, status) => sum + (counts[status] ?? 0), 0)

  return (
    <Page
      title="Leads"
      description="Quem demonstrou interesse e ainda não é cliente."
      actions={
        <Button onClick={() => setCreating(true)}>
          <Plus /> Novo lead
        </Button>
      }
    >
      <div role="group" aria-label="Filtrar por situação" className="mb-3 flex flex-wrap gap-1">
        <StatusFilter
          label="Todos"
          count={total}
          active={!filters.situacao}
          onClick={() => setFilter('situacao', '')}
        />
        {statuses.map((status) => (
          <StatusFilter
            key={status}
            label={leadStatusLabel[status]}
            count={counts && (counts[status] ?? 0)}
            active={filters.situacao === status}
            onClick={() => setFilter('situacao', status)}
          />
        ))}
      </div>
      <div className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&>button]:w-full [&>button]:min-w-0 sm:[&>button]:w-fit">
        <SearchInput
          value={filters.busca}
          onChange={(value) => setFilter('busca', value)}
          placeholder="Buscar por nome, empresa ou telefone"
          className="col-span-2 sm:w-80"
        />
        <FilterSelect
          label="Origem"
          value={filters.origem}
          onChange={(value) => setFilter('origem', value)}
          all="Todas"
          options={toOptions(sourceLabel)}
        />
        <OwnerFilter value={filters.responsavel} onChange={(value) => setFilter('responsavel', value)} />
      </div>

      {query.isError && !leads ? (
        <LoadError error={query.error} retry={() => query.refetch()} />
      ) : (
        <Panel className={cn('transition-opacity', query.isPlaceholderData && 'opacity-60')}>
          {!leads ? (
            <ListSkeleton rows={8} />
          ) : leads.length ? (
            <LeadList leads={leads} />
          ) : active || page > 1 ? (
            <Empty
              title="Nenhum lead com esses filtros"
              action={
                <Button variant="outline" onClick={clear}>
                  Limpar filtros
                </Button>
              }
            >
              Escolha outra situação ou remova algum filtro.
            </Empty>
          ) : (
            <Empty
              title="Nenhum lead por aqui"
              action={<Button onClick={() => setCreating(true)}>Cadastrar lead</Button>}
            >
              Anote quem pediu orçamento ou chamou no WhatsApp. Quando avançar, converta em cliente.
            </Empty>
          )}
          {query.data && (
            <Pagination page={page} pageSize={pageSize} total={query.data.total} onChange={setPage} />
          )}
        </Panel>
      )}

      {creating && <LeadForm onOpenChange={setCreating} onSaved={({ id }) => navigate(`/app/leads/${id}`)} />}
    </Page>
  )
}

function StatusFilter({
  label,
  count,
  active,
  onClick,
}: {
  label: string
  count?: number
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex h-11 items-center gap-1.5 rounded-sm px-3 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:h-9',
        active ? 'bg-brand text-brand-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {label}
      {count !== undefined && <span className="tabular font-normal">{count.toLocaleString('pt-BR')}</span>}
    </button>
  )
}

function LeadName({ lead }: { lead: Lead }) {
  return (
    <Link
      to={`/app/leads/${lead.id}`}
      className="block min-w-0 truncate font-bold outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
    >
      {lead.name}
    </Link>
  )
}

function StatusSelect({ lead, className }: { lead: Lead; className?: string }) {
  const { status, change, busy } = useLeadStatus(lead)
  if (status === 'Converted') return <Tag color={leadStatusColor.Converted}>{leadStatusLabel.Converted}</Tag>
  return (
    <Select value={status} disabled={busy} onValueChange={(value) => change(value as EditableStatus)}>
      <SelectTrigger aria-label={`Situação de ${lead.name}`} className={cn('relative z-10 bg-card', className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {editableStatuses.map((option) => (
          <SelectItem key={option} value={option}>
            <Tag color={leadStatusColor[option]}>{leadStatusLabel[option]}</Tag>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function LeadList({ leads }: { leads: Lead[] }) {
  return (
    <>
      <ul className="divide-y lg:hidden">
        {leads.map((lead) => (
          <li key={lead.id} className="relative px-4 py-3 hover:bg-accent">
            <div className="flex items-baseline justify-between gap-3">
              <LeadName lead={lead} />
              {lead.estimatedValue !== null && (
                <span className="tabular shrink-0 font-semibold">{money(lead.estimatedValue)}</span>
              )}
            </div>
            {lead.company && <p className="truncate text-sm">{lead.company}</p>}
            <div className="mt-1 flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-sm text-muted-foreground">
                {sourceLabel[lead.source]} · {ago(lead.createdAt)}
              </p>
              <StatusSelect lead={lead} className="shrink-0" />
            </div>
          </li>
        ))}
      </ul>

      <table className="w-full table-fixed max-lg:hidden">
        <thead className="border-b text-left text-sm text-muted-foreground [&_th]:px-4 [&_th]:py-2.5 [&_th]:font-semibold">
          <tr>
            <th scope="col" className="w-[28%]">
              Lead
            </th>
            <th scope="col" className="w-48">
              Situação
            </th>
            <th scope="col">Origem</th>
            <th scope="col">Responsável</th>
            <th scope="col">Chegou</th>
            <th scope="col" className="w-36 text-right">
              Valor estimado
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {leads.map((lead) => (
            <tr key={lead.id} className="relative hover:bg-accent [&>td]:truncate [&>td]:px-4 [&>td]:py-2.5">
              <td>
                <LeadName lead={lead} />
                {lead.company && (
                  <span className="block truncate text-sm text-muted-foreground">{lead.company}</span>
                )}
              </td>
              <td>
                <StatusSelect lead={lead} className="w-full" />
              </td>
              <td>{sourceLabel[lead.source]}</td>
              <td>{lead.owner?.name}</td>
              <td className="text-sm">{ago(lead.createdAt)}</td>
              <td
                className={cn(
                  'tabular text-right',
                  lead.estimatedValue === null ? 'text-sm text-muted-foreground' : 'font-semibold',
                )}
              >
                {lead.estimatedValue === null ? 'Não informado' : money(lead.estimatedValue)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
