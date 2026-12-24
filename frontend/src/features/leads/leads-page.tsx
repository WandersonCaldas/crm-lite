import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { MessageCircle, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { FilterSelect, OwnerFilter } from '@/components/form'
import { Empty, ListSkeleton, LoadError, Page, Pagination, Tag } from '@/components/page'
import { PosterMoney } from '@/components/money'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FilterBar, plainFilter } from '@/features/customers/filter-bar'
import { api } from '@/lib/api'
import { since, whatsappUrl } from '@/lib/format'
import { useCreateParam, useFilters } from '@/lib/hooks'
import { leadStatusColor, leadStatusLabel, sourceLabel, toOptions } from '@/lib/labels'
import type { Lead, LeadStatus, Paged } from '@/lib/types'
import { cn } from '@/lib/utils'
import { LeadForm } from './lead-form'
import { editableStatuses, useLeadStatus, type EditableStatus } from './use-lead-status'

type LeadPage = Paged<Lead> & { counts: Partial<Record<LeadStatus, number>> }

const pageSize = 20
const statusPlural: Record<LeadStatus, string> = {
  New: 'Novos',
  Contacted: 'Em contato',
  Qualified: 'Qualificados',
  Converted: 'Convertidos',
  Discarded: 'Descartados',
}
const statuses = Object.keys(statusPlural) as LeadStatus[]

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
      actions={
        <Button onClick={() => setCreating(true)}>
          <Plus /> Novo lead
        </Button>
      }
    >
      <div
        role="group"
        aria-label="Filtrar por situação"
        className="mb-6 grid grid-cols-3 gap-y-2 sm:mb-8 sm:flex sm:flex-wrap sm:gap-x-2 lg:gap-x-4"
      >
        <StatusFilter
          label="Todos"
          count={total}
          active={!filters.situacao}
          onClick={() => setFilter('situacao', '')}
        />
        {statuses.map((status) => (
          <StatusFilter
            key={status}
            label={statusPlural[status]}
            count={counts && (counts[status] ?? 0)}
            active={filters.situacao === status}
            closed={status === 'Converted' || status === 'Discarded'}
            onClick={() => setFilter('situacao', status)}
          />
        ))}
      </div>
      <FilterBar
        search={filters.busca}
        onSearch={(value) => setFilter('busca', value)}
        placeholder="Nome, empresa ou telefone"
        activeCount={[filters.origem, filters.responsavel].filter(Boolean).length}
      >
        <FilterSelect
          label="Origem"
          value={filters.origem}
          onChange={(value) => setFilter('origem', value)}
          all="Todas"
          className={plainFilter}
          options={toOptions(sourceLabel)}
        />
        <OwnerFilter
          value={filters.responsavel}
          onChange={(value) => setFilter('responsavel', value)}
          className={plainFilter}
        />
      </FilterBar>

      <div
        className={cn(
          'mt-4 border-t-2 border-foreground transition-opacity',
          query.isPlaceholderData && 'opacity-60',
        )}
      >
        {leads?.length ? (
          <LeadList leads={leads} />
        ) : leads && (active || page > 1) ? (
          <Empty
            large
            title="Nenhum lead com esses filtros"
            action={
              <Button variant="outline" onClick={clear}>
                Limpar filtros
              </Button>
            }
          >
            Escolha outra situação ou remova algum filtro.
          </Empty>
        ) : leads ? (
          <Empty
            large
            title="Quem chamou e ainda não comprou?"
            action={<Button onClick={() => setCreating(true)}>Cadastrar lead</Button>}
          >
            Anote quem pediu orçamento ou mandou mensagem. Quando avançar, converta em cliente.
          </Empty>
        ) : query.isError ? (
          <div className="py-6">
            <LoadError error={query.error} retry={() => query.refetch()} />
          </div>
        ) : (
          <ListSkeleton rows={8} />
        )}
        {query.data && (
          <div className="[&>nav]:pr-0 [&>nav]:pl-0">
            <Pagination page={page} pageSize={pageSize} total={query.data.total} onChange={setPage} />
          </div>
        )}
      </div>

      {creating && <LeadForm onOpenChange={setCreating} onSaved={({ id }) => navigate(`/app/leads/${id}`)} />}
    </Page>
  )
}

function StatusFilter({
  label,
  count,
  active,
  closed,
  onClick,
}: {
  label: string
  count?: number
  active: boolean
  /** Já saiu da fila: o número perde peso. */
  closed?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-md px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring sm:min-w-28 sm:px-4 lg:min-w-36',
        active ? 'bg-brand text-brand-foreground' : 'hover:bg-foreground/5',
      )}
    >
      <span className={cn('poster tabular block text-4xl lg:text-5xl', !active && (closed || !count) && 'text-muted-foreground')}>
        {count?.toLocaleString('pt-BR') ?? <span className="opacity-0">0</span>}
      </span>
      <span className={cn('mt-1 block text-sm', active ? 'font-bold' : 'text-muted-foreground')}>{label}</span>
    </button>
  )
}

function LeadName({ lead }: { lead: Lead }) {
  return (
    <>
      <Link
        to={`/app/leads/${lead.id}`}
        className="poster line-clamp-2 text-xl leading-[1.05] outline-none after:absolute after:inset-0 focus-visible:after:ring-[3px] focus-visible:after:ring-ring focus-visible:after:ring-inset lg:text-[1.375rem]"
      >
        {lead.name}
      </Link>
      {lead.company && <span className="mt-1 block text-sm text-muted-foreground">{lead.company}</span>}
    </>
  )
}

function StatusSelect({ lead }: { lead: Lead }) {
  const { status, change, busy } = useLeadStatus(lead)
  if (status === 'Converted') return <Tag color={leadStatusColor.Converted}>{leadStatusLabel.Converted}</Tag>
  return (
    <Select value={status} disabled={busy} onValueChange={(value) => change(value as EditableStatus)}>
      <SelectTrigger
        aria-label={`Situação de ${lead.name}`}
        className="relative z-10 -ml-2 border-transparent bg-transparent px-2 shadow-none hover:border-input dark:bg-transparent"
      >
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

/** Responder rápido é o que ganha o lead: a conversa abre direto da lista. */
function ReplyButton({ lead }: { lead: Lead }) {
  if (!lead.phone || lead.status === 'Converted' || lead.status === 'Discarded') return null
  return (
    <Button asChild variant="ghost" size="icon" className="relative z-10">
      <a
        href={whatsappUrl(lead.phone)}
        target="_blank"
        rel="noreferrer"
        aria-label={`WhatsApp de ${lead.name}`}
        title="Chamar no WhatsApp"
      >
        <MessageCircle className="size-5" />
      </a>
    </Button>
  )
}

const Arrival = ({ lead }: { lead: Lead }) =>
  lead.status === 'New' ? (
    <span className="font-semibold">espera {since(lead.createdAt)}</span>
  ) : (
    <span className="text-muted-foreground">{since(lead.createdAt)}</span>
  )

function LeadList({ leads }: { leads: Lead[] }) {
  return (
    <>
      <ul className="divide-y lg:hidden">
        {leads.map((lead) => (
          <li key={lead.id} className="relative pt-3.5 pb-1.5 active:bg-accent">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <LeadName lead={lead} />
              </div>
              {lead.estimatedValue !== null && (
                <PosterMoney value={lead.estimatedValue} className="tabular shrink-0 text-xl" />
              )}
            </div>
            <p className="mt-1.5 text-sm">
              <Arrival lead={lead} />
              <span className="ml-3 text-muted-foreground">{sourceLabel[lead.source]}</span>
            </p>
            <div className="flex min-h-11 items-center justify-between gap-3">
              <StatusSelect lead={lead} />
              <span className="-mr-3 sm:-mr-2">
                <ReplyButton lead={lead} />
              </span>
            </div>
          </li>
        ))}
      </ul>

      <table className="w-full max-lg:hidden">
        <thead className="text-left text-sm text-muted-foreground [&_th]:py-2.5 [&_th]:pr-6 [&_th]:font-normal">
          <tr>
            <th scope="col">Lead</th>
            <th scope="col" className="w-44">
              Chegou
            </th>
            <th scope="col" className="w-44">
              Origem
            </th>
            <th scope="col" className="w-44">
              Situação
            </th>
            <th scope="col" className="w-48 text-right">
              Valor estimado
            </th>
            <th scope="col" className="w-9 pr-0!">
              <span className="sr-only">Responder</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr
              key={lead.id}
              className="group relative [&>td]:border-t [&>td]:py-3 [&>td]:pr-6 [&>td]:align-baseline"
            >
              <td className="decoration-2 underline-offset-4 group-hover:[&>a]:underline">
                <LeadName lead={lead} />
              </td>
              <td>
                <Arrival lead={lead} />
              </td>
              <td>
                {sourceLabel[lead.source]}
                <span className="block text-sm text-muted-foreground">{lead.owner?.name}</span>
              </td>
              <td className="py-2!">
                <StatusSelect lead={lead} />
              </td>
              <td className="text-right">
                {lead.estimatedValue !== null && (
                  <PosterMoney value={lead.estimatedValue} className="tabular text-2xl" />
                )}
              </td>
              <td className="py-2! pr-0!">
                <ReplyButton lead={lead} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
