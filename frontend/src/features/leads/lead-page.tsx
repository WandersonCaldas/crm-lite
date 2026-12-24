import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { EllipsisVertical, Pencil } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useConfirm } from '@/components/confirm'
import { PosterMoney } from '@/components/money'
import { ListSkeleton, LoadError, Page } from '@/components/page'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ContactPoster } from '@/features/customers/contact-poster'
import { RecordTitle } from '@/features/customers/record-title'
import { Facts, QuerySection, Section, taskList } from '@/features/customers/section'
import { InteractionTimeline } from '@/features/interactions/timeline'
import { TaskForm } from '@/features/tasks/task-form'
import { TaskRow } from '@/features/tasks/task-row'
import { api } from '@/lib/api'
import { dateTime, since } from '@/lib/format'
import { leadStatusLabel, sourceLabel } from '@/lib/labels'
import { useCanDelete } from '@/lib/query'
import type { Lead, LeadStatus, Paged, Task } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ConvertDialog } from './convert-dialog'
import { LeadForm } from './lead-form'
import { useLeadStatus } from './use-lead-status'

export default function LeadPage() {
  const { id = '' } = useParams()
  const query = useQuery({ queryKey: ['leads', id], queryFn: () => api.get<Lead>(`/leads/${id}`) })
  if (query.data) return <LeadView key={id} lead={query.data} />
  return (
    <Page title="Lead">
      {query.isError ? (
        <LoadError error={query.error} retry={() => query.refetch()} />
      ) : (
        <ListSkeleton />
      )}
    </Page>
  )
}

function LeadView({ lead }: { lead: Lead }) {
  const navigate = useNavigate()
  const canDelete = useCanDelete(lead.owner?.id)
  const { status, change, busy } = useLeadStatus(lead)
  const [editing, setEditing] = useState(false)
  const [converting, setConverting] = useState(false)
  const [confirm, dialog] = useConfirm()
  const remove = useMutation({
    mutationFn: () => api.delete(`/leads/${lead.id}`),
    onSuccess: () => {
      toast.success('Lead excluído.')
      navigate('/app/leads', { replace: true })
    },
  })
  const [task, setTask] = useState<Task | 'new' | null>(null)
  const taskParams = { leadId: lead.id, view: 'open', pageSize: 100 }
  const tasks = useQuery({
    queryKey: ['tasks', taskParams],
    queryFn: () => api.get<Paged<Task>>('/tasks', taskParams),
    select: ({ items }) => items,
  })
  const converted = status === 'Converted'
  const discarded = status === 'Discarded'

  return (
    <Page
      documentTitle={lead.name}
      title={<RecordTitle>{lead.name}</RecordTitle>}
      description={
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {lead.company && <span>{lead.company}</span>}
          <span>{sourceLabel[lead.source]}</span>
          <span>Chegou {since(lead.createdAt)}</span>
        </span>
      }
      actions={
        <>
          {!converted && !discarded && (
            <Button onClick={() => setConverting(true)}>Converter em cliente</Button>
          )}
          <Button variant="ghost" onClick={() => setEditing(true)}>
            <Pencil /> Editar
          </Button>
          {(canDelete || (!converted && !discarded)) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Mais opções">
                  <EllipsisVertical />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {!converted && !discarded && (
                  <DropdownMenuItem disabled={busy} onSelect={() => change('Discarded')}>
                    Descartar lead
                  </DropdownMenuItem>
                )}
                {canDelete && !converted && !discarded && <DropdownMenuSeparator />}
                {canDelete && (
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() =>
                      confirm({
                        title: `Excluir ${lead.name}?`,
                        description: converted
                          ? 'O cliente criado a partir dele continua cadastrado. Esta ação não pode ser desfeita.'
                          : 'O histórico também será apagado. Para só tirar da lista, descarte o lead.',
                        onConfirm: () => remove.mutateAsync(),
                      })
                    }
                  >
                    Excluir lead
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </>
      }
    >
      {converted ? (
        <Notice text="Já virou cliente. O histórico continua na ficha nova.">
          {lead.customer && (
            <Button asChild>
              <Link to={`/app/clientes/${lead.customer.id}`} className="max-w-full">
                <span className="truncate">Abrir {lead.customer.name}</span>
              </Link>
            </Button>
          )}
        </Notice>
      ) : discarded ? (
        <Notice text="Descartado. Reabra se o interesse voltar.">
          <Button variant="outline" disabled={busy} onClick={() => change('Contacted')}>
            Reabrir lead
          </Button>
        </Notice>
      ) : (
        <StatusSteps
          status={status}
          busy={busy}
          onSelect={(step) => (step === 'Converted' ? setConverting(true) : change(step))}
        />
      )}

      <div className="mt-6 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-start">
        <div className="min-w-0 max-lg:contents lg:grid lg:gap-8">
          <ContactPoster
            phone={lead.phone}
            email={lead.email}
            onAdd={() => setEditing(true)}
            quiet={converted || discarded}
          />
          <div className="min-w-0 max-lg:order-1">
            {converted && lead.customer ? (
              <InteractionTimeline customerId={lead.customer.id} />
            ) : (
              <InteractionTimeline leadId={lead.id} />
            )}
          </div>
        </div>
        <div className="min-w-0 max-lg:contents lg:grid lg:gap-8">
          <dl>
            <dt className="text-muted-foreground">Valor estimado</dt>
            <dd className="mt-2">
              {lead.estimatedValue === null ? (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="poster min-h-11 rounded-sm text-4xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  Quanto pode valer?
                </button>
              ) : (
                <PosterMoney value={lead.estimatedValue} className="tabular text-6xl lg:text-7xl" />
              )}
            </dd>
          </dl>
          <QuerySection
            title="Tarefas abertas"
            addLabel="Nova tarefa"
            onAdd={() => setTask('new')}
            query={tasks}
            empty="Nada pendente. Crie uma tarefa para não perder o retorno."
            listClassName={taskList}
          >
            {(items) =>
              items.map((item) => <TaskRow key={item.id} task={item} onEdit={setTask} hideLink />)
            }
          </QuerySection>
          <div className="min-w-0 max-lg:order-2">
            <Section title="Dados do lead">
              {lead.notes && <p className="pb-4 break-words whitespace-pre-wrap">{lead.notes}</p>}
              <Facts
                rows={[
                  ['E-mail', lead.email],
                  ['Responsável', lead.owner?.name],
                  ['Cadastrado em', dateTime(lead.createdAt)],
                ]}
              />
            </Section>
          </div>
        </div>
      </div>

      {editing && <LeadForm lead={lead} onOpenChange={setEditing} />}
      {converting && <ConvertDialog lead={lead} onOpenChange={setConverting} />}
      {task && (
        <TaskForm
          open
          onOpenChange={(open) => !open && setTask(null)}
          task={task === 'new' ? undefined : task}
          defaults={{ lead: { id: lead.id, name: lead.name } }}
        />
      )}
      {dialog}
    </Page>
  )
}

function Notice({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-foreground pt-3">
      <p className="font-semibold">{text}</p>
      {children}
    </div>
  )
}

type Step = Exclude<LeadStatus, 'Discarded'>
const steps: Step[] = ['New', 'Contacted', 'Qualified', 'Converted']

function StatusSteps({
  status,
  busy,
  onSelect,
}: {
  status: Step
  busy: boolean
  onSelect: (step: Step) => void
}) {
  const current = steps.indexOf(status)
  return (
    <ol aria-label="Situação do lead" className="grid grid-cols-4 gap-1 sm:gap-2">
      {steps.map((step, index) => (
        <li key={step}>
          <button
            type="button"
            disabled={busy}
            aria-current={index === current ? 'step' : undefined}
            onClick={() => index !== current && onSelect(step)}
            className={cn(
              'poster block min-h-12 w-full border-t-4 pt-2.5 text-left align-top text-base outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring sm:text-2xl',
              index <= current ? 'border-foreground' : 'border-foreground/15 hover:border-foreground/50',
              index !== current && 'text-muted-foreground hover:text-foreground',
            )}
          >
            {step === 'Converted' ? 'Cliente' : leadStatusLabel[step]}
          </button>
        </li>
      ))}
    </ol>
  )
}
