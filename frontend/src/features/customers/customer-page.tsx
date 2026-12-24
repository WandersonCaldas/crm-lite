import { useState, type ReactNode } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { addDays } from 'date-fns'
import { EllipsisVertical, Pencil } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useConfirm } from '@/components/confirm'
import { PosterMoney } from '@/components/money'
import { ListSkeleton, LoadError, Page, Tag } from '@/components/page'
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
import { date, dateShort, document as formatDocument, due, money, phone as formatPhone, plural, since, time } from '@/lib/format'
import { appointmentTypeLabel } from '@/lib/labels'
import { useCanDelete } from '@/lib/query'
import type { Appointment, Contact, CustomerDetail, Opportunity, Paged, Task } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ContactForm } from './contact-form'
import { ContactIcons, ContactPoster } from './contact-poster'
import { CustomerForm } from './customer-form'
import { NextStep } from './next-step'
import { RecordTitle } from './record-title'
import { Facts, QuerySection, QuietNote, Section, taskList } from './section'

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
        <ListSkeleton />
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
  const place = [customer.city, customer.state].filter(Boolean).join(', ')
  const person = customer.contacts.find((contact) => contact.isPrimary) ?? customer.contacts[0]
  const reachable = person?.phone || person?.email ? person : undefined

  const [creatingOpportunity, setCreatingOpportunity] = useState(false)
  const [task, setTask] = useState<Task | 'new' | null>(null)
  const [appointment, setAppointment] = useState<Appointment | 'new' | null>(null)
  const { opportunities, tasks, appointments } = useOngoing(customer.id)
  const defaults = { customer: { id: customer.id, name: customer.name } }

  return (
    <Page
      documentTitle={customer.name}
      title={<RecordTitle>{customer.name}</RecordTitle>}
      description={
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {[customer.tradeName, customer.segment, place].filter(Boolean).map((text) => (
            <span key={text}>{text}</span>
          ))}
          {!customer.isActive && <Tag color="slate">Inativo</Tag>}
        </span>
      }
      actions={
        <>
          <Button variant="ghost" className="max-lg:-ml-3" onClick={() => setEditing(true)}>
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
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <ContactPoster
          person={reachable?.name}
          role={reachable?.position}
          phone={reachable?.phone ?? customer.phone}
          email={reachable?.email ?? customer.email}
          onAdd={() => setEditing(true)}
          quiet={!customer.isActive}
        >
          <p className="mt-2 text-sm">
            {customer.lastInteractionAt
              ? `Última conversa ${since(customer.lastInteractionAt)}`
              : 'Nenhuma conversa registrada'}
          </p>
        </ContactPoster>
        <div className="flex flex-col justify-between gap-x-10 gap-y-5 md:max-lg:flex-row md:max-lg:items-end md:max-lg:[&>*]:flex-1">
          <dl>
            <dt className="text-muted-foreground">
              Em aberto
              {customer.openOpportunities > 0 &&
                `, ${plural(customer.openOpportunities, 'oportunidade', 'oportunidades')}`}
            </dt>
            <dd className="mt-2">
              <PosterMoney value={customer.openValue} className="tabular text-6xl lg:text-7xl" />
            </dd>
            <div className="mt-4 flex items-baseline gap-2">
              <dt className="text-muted-foreground">Já ganho</dt>
              <dd className="tabular font-bold">{money(customer.wonValue)}</dd>
            </div>
          </dl>
          <NextStep
            tasks={tasks.data}
            appointments={appointments.data}
            onTask={setTask}
            onAppointment={setAppointment}
          />
        </div>
      </div>

      <Tabs
        defaultValue="history"
        className="mt-8 gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-10"
      >
        <TabsList
          variant="line"
          className="w-full justify-start gap-6 border-b p-0 group-data-[orientation=horizontal]/tabs:h-12 lg:hidden"
        >
          <MobileTab value="history">Histórico</MobileTab>
          <MobileTab value="ongoing">Andamento</MobileTab>
          <MobileTab value="profile">Contatos</MobileTab>
        </TabsList>
        <TabsContent value="history" forceMount className={cn(tabPanel, 'lg:row-span-2')}>
          <InteractionTimeline customerId={customer.id} />
        </TabsContent>
        <TabsContent value="ongoing" forceMount className={cn(tabPanel, 'grid content-start gap-6')}>
          <QuerySection
            title="Oportunidades"
            addLabel="Nova oportunidade"
            onAdd={() => setCreatingOpportunity(true)}
            query={opportunities}
            empty="Nenhuma. Crie uma quando houver interesse de compra."
          >
            {(items) => items.map((item) => <OpportunityRow key={item.id} opportunity={item} />)}
          </QuerySection>
          <QuerySection
            title="Tarefas abertas"
            addLabel="Nova tarefa"
            onAdd={() => setTask('new')}
            query={tasks}
            empty="Nada pendente com este cliente."
            listClassName={taskList}
          >
            {(items) => items.map((item) => <TaskRow key={item.id} task={item} onEdit={setTask} hideLink />)}
          </QuerySection>
          <QuerySection
            title="Próximos compromissos"
            addLabel="Novo compromisso"
            onAdd={() => setAppointment('new')}
            query={appointments}
            empty={`Nada marcado para os próximos ${agendaDays} dias.`}
          >
            {(items) =>
              items.map((item) => (
                <AppointmentRow key={item.id} appointment={item} onOpen={() => setAppointment(item)} />
              ))
            }
          </QuerySection>
        </TabsContent>
        <TabsContent value="profile" forceMount className={cn(tabPanel, 'grid content-start gap-6')}>
          <Contacts customer={customer} canDelete={canDelete} />
          <Section title="Cadastro">
            {customer.notes && <p className="pb-4 break-words whitespace-pre-wrap">{customer.notes}</p>}
            <Facts
              rows={[
                [
                  customer.type === 'Company' ? 'CNPJ' : 'CPF',
                  customer.document && formatDocument(customer.document, customer.type),
                ],
                ['Telefone', formatPhone(customer.phone)],
                ['E-mail', customer.email],
                ['Endereço', [customer.address, place].filter(Boolean).join(', ')],
                ['Responsável', customer.owner?.name],
                ['Cliente desde', date(customer.createdAt)],
              ]}
            />
          </Section>
        </TabsContent>
      </Tabs>

      {editing && <CustomerForm customer={customer} onOpenChange={setEditing} />}
      {creatingOpportunity && (
        <OpportunityForm open onOpenChange={setCreatingOpportunity} defaults={defaults} />
      )}
      {task && (
        <TaskForm
          open
          onOpenChange={(open) => !open && setTask(null)}
          task={task === 'new' ? undefined : task}
          defaults={defaults}
        />
      )}
      {appointment && (
        <AppointmentForm
          open
          onOpenChange={(open) => !open && setAppointment(null)}
          appointment={appointment === 'new' ? undefined : appointment}
          defaults={defaults}
        />
      )}
      {dialog}
    </Page>
  )
}

const tabPanel = 'min-w-0 max-lg:data-[state=inactive]:hidden'

function MobileTab({ value, children }: { value: string; children: ReactNode }) {
  return (
    <TabsTrigger
      value={value}
      className="h-full flex-none rounded-none border-0 px-0 text-base font-bold after:h-1! group-data-[orientation=horizontal]/tabs:after:bottom-[-1px]"
    >
      {children}
    </TabsTrigger>
  )
}

function useOngoing(customerId: string) {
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
  return { opportunities, tasks, appointments }
}

const rowFocus =
  'outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset'

function AppointmentRow({ appointment, onOpen }: { appointment: Appointment; onOpen: () => void }) {
  const { title, type, startsAt, location } = appointment
  return (
    <li>
      <button type="button" onClick={onOpen} className={cn('group block w-full py-3 text-left', rowFocus)}>
        <span className="flex items-baseline justify-between gap-3">
          <span className="font-semibold underline-offset-4 group-hover:underline">{title}</span>
          <span className="tabular shrink-0 text-sm">
            {due(startsAt)}, {time(startsAt)}
          </span>
        </span>
        <span className="block text-sm text-muted-foreground">
          {[appointmentTypeLabel[type], location].filter(Boolean).join(', ')}
        </span>
      </button>
    </li>
  )
}

function OpportunityRow({ opportunity }: { opportunity: Opportunity }) {
  const { id, title, stage, value, expectedCloseDate, closedAt } = opportunity
  const open = stage.kind === 'Open'
  const when = closedAt ? date(closedAt) : expectedCloseDate && `fecha ${dateShort(expectedCloseDate)}`
  return (
    <li>
      <Link to={`/app/oportunidades/${id}`} className={cn('group block py-3', rowFocus)}>
        <span className="flex items-start justify-between gap-4">
          <span
            className={cn(
              'min-w-0 break-words underline-offset-4 group-hover:underline',
              open ? 'font-semibold' : 'text-muted-foreground',
            )}
          >
            {title}
          </span>
          {open ? (
            <PosterMoney value={value} className="tabular mt-0.5 shrink-0 text-xl" />
          ) : (
            <span className="tabular shrink-0 text-muted-foreground">{money(value)}</span>
          )}
        </span>
        <span className="mt-0.5 flex justify-between gap-3 text-sm text-muted-foreground">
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
    <Section title="Contatos" addLabel="Novo contato" onAdd={() => setEditing('new')}>
      {contacts.length ? (
        <ul className="divide-y border-t">
          {contacts.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-2 py-1.5">
              <button
                type="button"
                onClick={() => setEditing(item)}
                className={cn('group min-h-11 min-w-32 flex-1 rounded-sm text-left', rowFocus)}
              >
                <span className="sr-only">Editar </span>
                <span className="block font-semibold break-words underline-offset-4 group-hover:underline">
                  {item.name}
                </span>
                <span className="tabular block text-sm text-muted-foreground">
                  {[item.position, formatPhone(item.phone)].filter(Boolean).join(', ')}
                </span>
              </button>
              <div className="-mr-2.5 flex">
                <ContactIcons name={item.name} phone={item.phone} email={item.email} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <QuietNote>Ninguém cadastrado. Inclua quem atende você por lá.</QuietNote>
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
    </Section>
  )
}
