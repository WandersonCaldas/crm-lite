import { useState, type ReactNode } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { addDays } from 'date-fns'
import { EllipsisVertical, Pencil, Plus } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useConfirm } from '@/components/confirm'
import { PosterMoney } from '@/components/money'
import { ListSkeleton, LoadError, Page, Panel, Tag } from '@/components/page'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AppointmentForm } from '@/features/agenda/appointment-form'
import { InteractionTimeline } from '@/features/interactions/timeline'
import { OpportunityForm } from '@/features/pipeline/opportunity-form'
import { TaskForm } from '@/features/tasks/task-form'
import { TaskRow } from '@/features/tasks/task-row'
import { api } from '@/lib/api'
import { ago, date, dateShort, document as formatDocument, due, money, plural, time } from '@/lib/format'
import { appointmentTypeLabel } from '@/lib/labels'
import { useCanDelete } from '@/lib/query'
import type { Appointment, Contact, CustomerDetail, Opportunity, Paged, Ref, Task } from '@/lib/types'
import { ContactActions, ContactIcons } from './contact-actions'
import { ContactForm } from './contact-form'
import { CustomerForm } from './customer-form'
import { RelatedPanel } from './related-panel'

/** A agenda aceita no máximo 100 dias por consulta. */
const agendaDays = 90

export default function CustomerPage() {
  const { id = '' } = useParams()
  const query = useQuery({
    queryKey: ['customers', id],
    queryFn: () => api.get<CustomerDetail>(`/customers/${id}`),
  })
  if (query.data) return <CustomerView key={id} customer={query.data} />
  return (
    <Page title="Cliente">
      {query.isError ? (
        <LoadError error={query.error} retry={() => query.refetch()} />
      ) : (
        <Panel>
          <ListSkeleton />
        </Panel>
      )}
    </Page>
  )
}

function CustomerView({ customer }: { customer: CustomerDetail }) {
  const navigate = useNavigate()
  const canDelete = useCanDelete(customer.owner?.id)
  const [editing, setEditing] = useState(false)
  const [confirm, dialog] = useConfirm()
  const remove = useMutation({
    mutationFn: () => api.delete(`/customers/${customer.id}`),
    onSuccess: () => {
      toast.success('Cliente excluído.')
      navigate('/app/clientes', { replace: true })
    },
  })
  const place = [customer.city, customer.state].filter(Boolean).join('-')
  const summary = [customer.tradeName, customer.segment, place].filter(Boolean).join(' · ')

  return (
    <Page
      title={customer.name}
      description={
        (summary || !customer.isActive) && (
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {summary}
            {!customer.isActive && <Tag color="slate">Inativo</Tag>}
          </span>
        )
      }
      actions={
        <>
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil /> Editar
          </Button>
          {canDelete && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Mais opções">
                  <EllipsisVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() =>
                    confirm({
                      title: `Excluir ${customer.name}?`,
                      description: 'Contatos e histórico também serão apagados. Esta ação não pode ser desfeita.',
                      onConfirm: () => remove.mutateAsync(),
                    })
                  }
                >
                  Excluir cliente
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </>
      }
    >
      <CustomerStatus customer={customer} onAddChannel={() => setEditing(true)} />

      <Tabs defaultValue="history" className="mt-4 gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:grid-rows-[auto_1fr] lg:items-start">
        <TabsList className="w-full rounded-md border bg-card p-1 group-data-[orientation=horizontal]/tabs:h-13 lg:hidden">
          <MobileTab value="history">Histórico</MobileTab>
          <MobileTab value="ongoing">Andamento</MobileTab>
          <MobileTab value="profile">Contatos</MobileTab>
        </TabsList>
        <TabsContent
          value="history"
          forceMount
          className="min-w-0 max-lg:data-[state=inactive]:hidden lg:row-span-2"
        >
          <InteractionTimeline customerId={customer.id} />
        </TabsContent>
        <TabsContent
          value="ongoing"
          forceMount
          className="grid min-w-0 content-start gap-4 max-lg:data-[state=inactive]:hidden"
        >
          <Ongoing customer={customer} />
        </TabsContent>
        <TabsContent
          value="profile"
          forceMount
          className="grid min-w-0 content-start gap-4 max-lg:data-[state=inactive]:hidden"
        >
          <Contacts customer={customer} canDelete={canDelete} />
          <Details customer={customer} />
        </TabsContent>
      </Tabs>

      {editing && <CustomerForm customer={customer} onOpenChange={setEditing} />}
      {dialog}
    </Page>
  )
}

function MobileTab({ value, children }: { value: string; children: ReactNode }) {
  return (
    <TabsTrigger
      value={value}
      className="rounded-sm font-semibold data-[state=active]:bg-brand data-[state=active]:text-brand-foreground group-data-[variant=default]/tabs-list:data-[state=active]:shadow-none dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-brand dark:data-[state=active]:text-brand-foreground"
    >
      {children}
    </TabsTrigger>
  )
}

/** Responde de cara: com quem falar, por onde e quanto há em jogo. */
function CustomerStatus({ customer, onAddChannel }: { customer: CustomerDetail; onAddChannel: () => void }) {
  const person = customer.contacts.find((contact) => contact.isPrimary) ?? customer.contacts[0]
  const phone = person?.phone ?? customer.phone
  const email = person?.email ?? customer.email
  const usesPerson = !!person && !!(person.phone || person.email)

  return (
    <Panel className="flex flex-col gap-5 p-4 sm:p-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <p className="font-bold">
          {usesPerson
            ? `Falar com ${person.name}${person.position ? `, ${person.position}` : ''}`
            : 'Falar com o cliente'}
        </p>
        <p className="mt-0.5 mb-3 text-sm text-muted-foreground">
          {customer.lastInteractionAt
            ? `Último contato ${ago(customer.lastInteractionAt)}`
            : 'Nenhum contato registrado até agora'}
        </p>
        {phone || email ? (
          <ContactActions phone={phone} email={email} />
        ) : (
          <Button variant="outline" onClick={onAddChannel}>
            Adicionar telefone ou e-mail
          </Button>
        )}
      </div>
      <dl className="flex flex-wrap gap-x-8 gap-y-4 max-lg:border-t max-lg:pt-4">
        <div>
          <dt className="mb-1.5 text-sm text-muted-foreground">
            Em aberto
            {customer.openOpportunities > 0 &&
              `, ${plural(customer.openOpportunities, 'oportunidade', 'oportunidades')}`}
          </dt>
          <dd>
            <PosterMoney value={customer.openValue} className="text-4xl sm:text-5xl" />
          </dd>
        </div>
        <div>
          <dt className="mb-1.5 text-sm text-muted-foreground">Já ganho</dt>
          <dd>
            <PosterMoney value={customer.wonValue} className="text-4xl text-muted-foreground sm:text-5xl" />
          </dd>
        </div>
      </dl>
    </Panel>
  )
}

function Ongoing({ customer }: { customer: CustomerDetail }) {
  const customerId = customer.id
  const ref: Ref = { id: customer.id, name: customer.name }
  const [creatingOpportunity, setCreatingOpportunity] = useState(false)
  const [task, setTask] = useState<Task | 'new' | null>(null)
  const [appointment, setAppointment] = useState<Appointment | 'new' | null>(null)
  const [now] = useState(() => new Date())
  const period = { from: now.toISOString(), to: addDays(now, agendaDays).toISOString() }

  const opportunities = useQuery({
    queryKey: ['opportunities', { customerId }],
    queryFn: () => api.get<Paged<Opportunity>>('/opportunities', { customerId, pageSize: 100 }),
    select: ({ items }) => [
      ...items.filter((item) => item.stage.kind === 'Open'),
      ...items.filter((item) => item.stage.kind !== 'Open'),
    ],
  })
  const tasks = useQuery({
    queryKey: ['tasks', { customerId, view: 'open' }],
    queryFn: () => api.get<Paged<Task>>('/tasks', { customerId, view: 'open', pageSize: 100 }),
    select: ({ items }) => items,
  })
  const appointments = useQuery({
    queryKey: ['appointments', { customerId, ...period }],
    queryFn: () => api.get<Appointment[]>('/appointments', { customerId, ...period }),
  })

  return (
    <>
      <RelatedPanel
        title="Oportunidades"
        addLabel="Nova"
        onAdd={() => setCreatingOpportunity(true)}
        query={opportunities}
        empty="Nenhuma oportunidade. Crie uma quando houver interesse de compra."
      >
        {(items) => items.map((item) => <OpportunityRow key={item.id} opportunity={item} />)}
      </RelatedPanel>
      <RelatedPanel
        title="Tarefas abertas"
        addLabel="Nova"
        onAdd={() => setTask('new')}
        query={tasks}
        empty="Nada pendente com este cliente."
      >
        {(items) => items.map((item) => <TaskRow key={item.id} task={item} onEdit={setTask} />)}
      </RelatedPanel>
      <RelatedPanel
        title="Próximos compromissos"
        addLabel="Novo"
        onAdd={() => setAppointment('new')}
        query={appointments}
        empty={`Nada marcado para os próximos ${agendaDays} dias.`}
      >
        {(items) =>
          items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setAppointment(item)}
                className="block w-full px-4 py-3 text-left hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                <span className="block truncate font-semibold">{item.title}</span>
                <span className="tabular block truncate text-sm text-muted-foreground">
                  {[`${due(item.startsAt)} às ${time(item.startsAt)}`, appointmentTypeLabel[item.type], item.location]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </button>
            </li>
          ))
        }
      </RelatedPanel>

      {creatingOpportunity && (
        <OpportunityForm open onOpenChange={setCreatingOpportunity} defaults={{ customer: ref }} />
      )}
      {task && (
        <TaskForm
          open
          onOpenChange={(open) => !open && setTask(null)}
          task={task === 'new' ? undefined : task}
          defaults={{ customer: ref }}
        />
      )}
      {appointment && (
        <AppointmentForm
          open
          onOpenChange={(open) => !open && setAppointment(null)}
          appointment={appointment === 'new' ? undefined : appointment}
          defaults={{ customer: ref }}
        />
      )}
    </>
  )
}

function OpportunityRow({ opportunity }: { opportunity: Opportunity }) {
  const { id, title, stage, value, expectedCloseDate, closedAt } = opportunity
  const when = closedAt ? date(closedAt) : expectedCloseDate && `previsão ${dateShort(expectedCloseDate)}`
  return (
    <li>
      <Link
        to={`/app/oportunidades/${id}`}
        className="block px-4 py-3 hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="flex justify-between gap-3">
          <span className="truncate font-semibold">{title}</span>
          <span className="tabular shrink-0 font-semibold">{money(value)}</span>
        </span>
        <span className="flex justify-between gap-3 text-sm text-muted-foreground">
          <Tag color={stage.color}>{stage.name}</Tag>
          {when && <span className="tabular">{when}</span>}
        </span>
      </Link>
    </li>
  )
}

function Contacts({ customer, canDelete }: { customer: CustomerDetail; canDelete: boolean }) {
  const { contacts } = customer
  const [editing, setEditing] = useState<Contact | 'new' | null>(null)
  const [confirm, dialog] = useConfirm()
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/contacts/${id}`),
    onSuccess: () => {
      toast.success('Contato excluído.')
      setEditing(null)
    },
  })
  const contact = editing === 'new' ? undefined : (editing ?? undefined)

  return (
    <Panel
      title="Contatos"
      action={
        <Button variant="ghost" size="sm" className="-mr-2" onClick={() => setEditing('new')}>
          <Plus /> Novo
        </Button>
      }
    >
      {contacts.length ? (
        <ul className="divide-y">
          {contacts.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-2 py-2 pr-2 pl-4">
              <button
                type="button"
                onClick={() => setEditing(item)}
                className="min-h-11 min-w-32 flex-1 rounded-sm text-left hover:underline focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="sr-only">Editar </span>
                <span className="block font-semibold break-words">{item.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {[item.isPrimary && 'Principal', item.position].filter(Boolean).join(' · ')}
                </span>
              </button>
              <div className="flex">
                <ContactIcons name={item.name} phone={item.phone} email={item.email} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-4 text-sm text-muted-foreground">
          Nenhuma pessoa cadastrada. Inclua quem atende você por lá.
        </p>
      )}
      {editing && (
        <ContactForm
          customerId={customer.id}
          contact={contact}
          suggestPrimary={contacts.length === 0}
          onOpenChange={(open) => !open && setEditing(null)}
          onDelete={
            contact && canDelete
              ? () =>
                  confirm({
                    title: `Excluir ${contact.name}?`,
                    onConfirm: () => remove.mutateAsync(contact.id),
                  })
              : undefined
          }
        />
      )}
      {dialog}
    </Panel>
  )
}

function Details({ customer }: { customer: CustomerDetail }) {
  const place = [customer.city, customer.state].filter(Boolean).join('-')
  const rows: [string, string | null | undefined][] = [
    [customer.type === 'Company' ? 'CNPJ' : 'CPF', formatDocument(customer.document, customer.type)],
    ['Endereço', [customer.address, place].filter(Boolean).join(', ')],
    ['Responsável', customer.owner?.name],
    ['Cliente desde', date(customer.createdAt)],
    ['Observações', customer.notes],
  ]
  return (
    <Panel title="Cadastro">
      <dl className="grid gap-3 px-4 py-4 text-sm">
        {rows.map(
          ([label, value]) =>
            value && (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="break-words whitespace-pre-wrap">{value}</dd>
              </div>
            ),
        )}
      </dl>
    </Panel>
  )
}
