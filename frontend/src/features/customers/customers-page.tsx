import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { differenceInDays, parseISO } from 'date-fns'
import { Download, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { FilterSelect, OwnerFilter } from '@/components/form'
import { Empty, ListSkeleton, LoadError, Page, Pagination, Tag } from '@/components/page'
import { PosterMoney } from '@/components/money'
import { Button } from '@/components/ui/button'
import { api, toQuery } from '@/lib/api'
import { money, since } from '@/lib/format'
import { useCreateParam, useFilters } from '@/lib/hooks'
import type { Customer, Paged } from '@/lib/types'
import { cn } from '@/lib/utils'
import { CustomerForm } from './customer-form'
import { FilterBar, plainFilter } from './filter-bar'

const pageSize = 20

export default function CustomersPage() {
  const navigate = useNavigate()
  const [creating, setCreating] = useCreateParam()
  const { filters, setFilter, page, setPage, clear } = useFilters([
    'busca',
    'situacao',
    'tipo',
    'responsavel',
    'ordem',
  ])
  const params = {
    search: filters.busca,
    isActive: filters.situacao && filters.situacao === 'ativos',
    type: filters.tipo,
    ownerId: filters.responsavel,
    sort: filters.ordem,
  }
  const activeCount = [filters.situacao, filters.tipo, filters.responsavel].filter(Boolean).length
  const filtered = !!filters.busca || activeCount > 0
  const query = useQuery({
    queryKey: ['customers', { ...params, page }],
    queryFn: () => api.get<Paged<Customer>>('/customers', { ...params, page, pageSize }),
    placeholderData: keepPreviousData,
  })
  const customers = query.data?.items

  return (
    <Page
      documentTitle="Clientes"
      title={
        <>
          Clientes{' '}
          {query.data && (
            <span className="tabular font-normal text-muted-foreground">
              {query.data.total.toLocaleString('pt-BR')}
            </span>
          )}
        </>
      }
      actions={
        <>
          <Button asChild variant="ghost" className="max-sm:hidden">
            <a href={`/api/customers/export${toQuery(params)}`} download>
              <Download /> Exportar CSV
            </a>
          </Button>
          <Button onClick={() => setCreating(true)}>
            <Plus /> Novo cliente
          </Button>
        </>
      }
    >
      <FilterBar
        search={filters.busca}
        onSearch={(value) => setFilter('busca', value)}
        placeholder="Nome, documento ou cidade"
        activeCount={activeCount}
      >
        <FilterSelect
          label="Situação"
          value={filters.situacao}
          onChange={(value) => setFilter('situacao', value)}
          all="Todas"
          className={plainFilter}
          options={[
            { value: 'ativos', label: 'Ativos' },
            { value: 'inativos', label: 'Inativos' },
          ]}
        />
        <FilterSelect
          label="Tipo"
          value={filters.tipo}
          onChange={(value) => setFilter('tipo', value)}
          className={plainFilter}
          options={[
            { value: 'Company', label: 'Empresas' },
            { value: 'Person', label: 'Pessoas' },
          ]}
        />
        <OwnerFilter
          value={filters.responsavel}
          onChange={(value) => setFilter('responsavel', value)}
          className={plainFilter}
        />
        <FilterSelect
          label="Ordem"
          value={filters.ordem}
          onChange={(value) => setFilter('ordem', value)}
          all="Nome"
          className={plainFilter}
          options={[
            { value: 'recent', label: 'Mais recentes' },
            { value: 'value', label: 'Maior valor' },
          ]}
        />
        <a
          href={`/api/customers/export${toQuery(params)}`}
          download
          className="flex h-11 items-center gap-2 text-sm font-semibold sm:hidden"
        >
          <Download aria-hidden className="size-4" /> Exportar CSV
        </a>
      </FilterBar>

      <div
        className={cn(
          'mt-4 border-t-2 border-foreground transition-opacity',
          query.isPlaceholderData && 'opacity-60',
        )}
      >
        {customers?.length ? (
          <CustomerList customers={customers} indexed={!filters.ordem} />
        ) : customers && (filtered || page > 1) ? (
          <Empty
            large
            title="Ninguém com esses filtros"
            action={
              <Button variant="outline" onClick={clear}>
                Limpar filtros
              </Button>
            }
          >
            Confira a escrita ou remova algum filtro.
          </Empty>
        ) : customers ? (
          <Empty
            large
            title="Sua carteira começa com um nome"
            action={<Button onClick={() => setCreating(true)}>Cadastrar cliente</Button>}
          >
            Contatos, conversas e oportunidades ficam guardados na ficha de cada cliente.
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

      {creating && (
        <CustomerForm onOpenChange={setCreating} onSaved={({ id }) => navigate(`/app/clientes/${id}`)} />
      )}
    </Page>
  )
}

const coldAfterDays = 30
const place = ({ city, state }: Customer) => [city, state].filter(Boolean).join(', ')
const letterOf = ({ name }: Customer) => {
  const letter = name.normalize('NFD').charAt(0).toUpperCase()
  return /[A-Z]/.test(letter) ? letter : '#'
}

/** Há dinheiro na mesa e ninguém fala com o cliente há um mês. */
const isCold = ({ openValue, lastInteractionAt }: Customer) =>
  openValue > 0 &&
  (!lastInteractionAt || differenceInDays(new Date(), parseISO(lastInteractionAt)) > coldAfterDays)

function CustomerName({ customer }: { customer: Customer }) {
  return (
    <Link
      to={`/app/clientes/${customer.id}`}
      className="poster line-clamp-3 text-xl leading-[1.05] outline-none after:absolute after:inset-0 focus-visible:after:ring-[3px] focus-visible:after:ring-ring focus-visible:after:ring-inset lg:line-clamp-2 lg:text-[1.375rem]"
    >
      {customer.name}
    </Link>
  )
}

function CustomerDetails({ customer }: { customer: Customer }) {
  const details = [customer.tradeName, place(customer)].filter(Boolean)
  if (!details.length && customer.isActive) return null
  return (
    <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted-foreground">
      {details.map((detail) => (
        <span key={detail}>{detail}</span>
      ))}
      {!customer.isActive && <Tag color="slate">Inativo</Tag>}
    </p>
  )
}

function LastContact({ customer }: { customer: Customer }) {
  const text = customer.lastInteractionAt ? since(customer.lastInteractionAt) : 'sem contato'
  return isCold(customer) ? (
    <span className="font-semibold text-warning">{text}</span>
  ) : (
    <span className="text-muted-foreground">{text}</span>
  )
}

/** Caderneta: letra na margem quando a ordem é alfabética, nome e dinheiro em letra de cartaz. */
function CustomerList({ customers, indexed }: { customers: Customer[]; indexed: boolean }) {
  const rows = customers.map((customer, index) => {
    const letter = indexed ? letterOf(customer) : ''
    const previous = customers[index - 1]
    return { customer, letter: previous && indexed && letterOf(previous) === letter ? '' : letter }
  })
  return (
    <>
      <ul className="lg:hidden">
        {rows.map(({ customer, letter }) => (
          <li key={customer.id} className="group relative flex">
            {indexed && <Letter className="w-8 pt-3.5 sm:w-12">{letter}</Letter>}
            <div className="min-w-0 flex-1 border-b py-3.5 group-active:bg-accent">
              <div className="flex items-start justify-between gap-4">
                <CustomerName customer={customer} />
                {customer.openValue > 0 && (
                  <p className="shrink-0">
                    <span className="sr-only">Em aberto: </span>
                    <PosterMoney value={customer.openValue} className="tabular text-xl" />
                  </p>
                )}
              </div>
              <CustomerDetails customer={customer} />
              <p className="mt-1 flex justify-between gap-4 text-sm">
                <LastContact customer={customer} />
                {customer.wonValue > 0 && (
                  <span className="tabular shrink-0 text-muted-foreground">ganho {money(customer.wonValue)}</span>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <table className="w-full max-lg:hidden">
        <thead className="text-left text-sm text-muted-foreground [&_th]:py-2.5 [&_th]:pr-6 [&_th]:font-normal">
          <tr>
            {indexed && (
              <th scope="col" className="w-16">
                <span className="sr-only">Letra</span>
              </th>
            )}
            <th scope="col">Cliente</th>
            <th scope="col" className="w-44">
              Responsável
            </th>
            <th scope="col" className="w-36">
              Último contato
            </th>
            <th scope="col" className="w-40 text-right">
              Já ganho
            </th>
            <th scope="col" className="w-48 pr-3! text-right">
              Em aberto
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ customer, letter }) => (
            <tr
              key={customer.id}
              className="group relative [&>td]:border-t [&>td]:py-3 [&>td]:pr-6 [&>td]:align-baseline"
            >
              {indexed && (
                <td className={cn(!letter && 'border-t-transparent!')}>
                  <Letter>{letter}</Letter>
                </td>
              )}
              <td className="decoration-2 underline-offset-4 group-hover:[&>a]:underline">
                <CustomerName customer={customer} />
                <CustomerDetails customer={customer} />
              </td>
              <td>{customer.owner?.name}</td>
              <td>
                <LastContact customer={customer} />
              </td>
              <td className="tabular text-right whitespace-nowrap text-muted-foreground">
                {customer.wonValue > 0 && money(customer.wonValue)}
              </td>
              <td className="pr-3! text-right">
                {customer.openValue > 0 && (
                  <PosterMoney value={customer.openValue} className="tabular text-2xl" />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function Letter({ children, className }: { children: string; className?: string }) {
  return (
    <span aria-hidden className={cn('poster block shrink-0 text-2xl text-muted-foreground lg:text-3xl', className)}>
      {children}
    </span>
  )
}
