import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Download, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { FilterSelect, OwnerFilter } from '@/components/form'
import { Empty, ListSkeleton, LoadError, Page, Pagination, Panel, SearchInput, Tag } from '@/components/page'
import { Button } from '@/components/ui/button'
import { api, toQuery } from '@/lib/api'
import { ago, money, plural } from '@/lib/format'
import { useCreateParam, useFilters } from '@/lib/hooks'
import type { Customer, Paged } from '@/lib/types'
import { cn } from '@/lib/utils'
import { CustomerForm } from './customer-form'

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
  const filtered = !!(filters.busca || filters.situacao || filters.tipo || filters.responsavel)
  const query = useQuery({
    queryKey: ['customers', { ...params, page }],
    queryFn: () => api.get<Paged<Customer>>('/customers', { ...params, page, pageSize }),
    placeholderData: keepPreviousData,
  })
  const customers = query.data?.items

  return (
    <Page
      title="Clientes"
      description={query.data && plural(query.data.total, 'cliente', 'clientes') + (filtered ? ' no filtro' : '')}
      actions={
        <>
          <Button asChild variant="outline">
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
      <div className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&>button]:w-full [&>button]:min-w-0 sm:[&>button]:w-fit">
        <SearchInput
          value={filters.busca}
          onChange={(value) => setFilter('busca', value)}
          placeholder="Buscar por nome, documento ou cidade"
          className="col-span-2 sm:w-80"
        />
        <FilterSelect
          label="Situação"
          value={filters.situacao}
          onChange={(value) => setFilter('situacao', value)}
          all="Todas"
          options={[
            { value: 'ativos', label: 'Ativos' },
            { value: 'inativos', label: 'Inativos' },
          ]}
        />
        <FilterSelect
          label="Tipo"
          value={filters.tipo}
          onChange={(value) => setFilter('tipo', value)}
          options={[
            { value: 'Company', label: 'Empresas' },
            { value: 'Person', label: 'Pessoas' },
          ]}
        />
        <OwnerFilter value={filters.responsavel} onChange={(value) => setFilter('responsavel', value)} />
        <FilterSelect
          label="Ordem"
          value={filters.ordem}
          onChange={(value) => setFilter('ordem', value)}
          all="Nome"
          options={[
            { value: 'recent', label: 'Mais recentes' },
            { value: 'value', label: 'Maior valor' },
          ]}
        />
      </div>

      {query.isError && !customers ? (
        <LoadError error={query.error} retry={() => query.refetch()} />
      ) : (
        <Panel className={cn('transition-opacity', query.isPlaceholderData && 'opacity-60')}>
          {!customers ? (
            <ListSkeleton rows={8} />
          ) : customers.length ? (
            <CustomerList customers={customers} />
          ) : filtered || page > 1 ? (
            <Empty
              title="Nenhum cliente com esses filtros"
              action={
                <Button variant="outline" onClick={clear}>
                  Limpar filtros
                </Button>
              }
            >
              Confira a escrita ou remova algum filtro.
            </Empty>
          ) : (
            <Empty
              title="Você ainda não tem clientes"
              action={<Button onClick={() => setCreating(true)}>Cadastrar cliente</Button>}
            >
              Cadastre o primeiro para guardar contatos, conversas e oportunidades em um só lugar.
            </Empty>
          )}
          {query.data && (
            <Pagination page={page} pageSize={pageSize} total={query.data.total} onChange={setPage} />
          )}
        </Panel>
      )}

      {creating && (
        <CustomerForm onOpenChange={setCreating} onSaved={({ id }) => navigate(`/app/clientes/${id}`)} />
      )}
    </Page>
  )
}

const place = ({ city, state }: Customer) => [city, state].filter(Boolean).join('-')
const lastContact = ({ lastInteractionAt }: Customer) =>
  lastInteractionAt ? ago(lastInteractionAt) : 'Sem contato'

function CustomerName({ customer }: { customer: Customer }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Link
        to={`/app/clientes/${customer.id}`}
        className="truncate font-bold outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
      >
        {customer.name}
      </Link>
      {!customer.isActive && (
        <Tag color="slate" className="text-muted-foreground">
          Inativo
        </Tag>
      )}
    </span>
  )
}

function CustomerList({ customers }: { customers: Customer[] }) {
  return (
    <>
      <ul className="divide-y lg:hidden">
        {customers.map((customer) => (
          <li key={customer.id} className="relative px-4 py-3 hover:bg-accent">
            <div className="flex items-baseline justify-between gap-3">
              <CustomerName customer={customer} />
              {customer.openValue > 0 && (
                <span className="tabular shrink-0 font-semibold">
                  <span className="sr-only">Em aberto: </span>
                  {money(customer.openValue)}
                </span>
              )}
            </div>
            {customer.tradeName && <p className="truncate text-sm">{customer.tradeName}</p>}
            <div className="flex justify-between gap-3 text-sm text-muted-foreground">
              <p className="truncate">
                {[place(customer), customer.owner?.name, lastContact(customer)].filter(Boolean).join(' · ')}
              </p>
              {customer.wonValue > 0 && (
                <p className="tabular shrink-0">{money(customer.wonValue)} ganhos</p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <table className="w-full table-fixed max-lg:hidden">
        <thead className="border-b text-left text-sm text-muted-foreground [&_th]:px-4 [&_th]:py-2.5 [&_th]:font-semibold">
          <tr>
            <th scope="col" className="w-[30%]">
              Cliente
            </th>
            <th scope="col">Cidade</th>
            <th scope="col">Responsável</th>
            <th scope="col">Último contato</th>
            <th scope="col" className="w-36 text-right">
              Em aberto
            </th>
            <th scope="col" className="w-36 text-right">
              Ganho
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {customers.map((customer) => (
            <tr key={customer.id} className="relative hover:bg-accent [&>td]:truncate [&>td]:px-4 [&>td]:py-3">
              <td>
                <CustomerName customer={customer} />
                {customer.tradeName && (
                  <span className="block truncate text-sm text-muted-foreground">{customer.tradeName}</span>
                )}
              </td>
              <td>{place(customer)}</td>
              <td>{customer.owner?.name}</td>
              <td className={cn('text-sm', !customer.lastInteractionAt && 'text-muted-foreground')}>
                {lastContact(customer)}
              </td>
              <td
                className={cn(
                  'tabular text-right',
                  customer.openValue ? 'font-semibold' : 'text-muted-foreground',
                )}
              >
                {money(customer.openValue)}
              </td>
              <td className={cn('tabular text-right', !customer.wonValue && 'text-muted-foreground')}>
                {money(customer.wonValue)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
