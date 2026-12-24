import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Check, EllipsisVertical, Pencil } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useConfirm } from '@/components/confirm'
import { PosterMoney } from '@/components/money'
import { ListSkeleton, LoadError, Page, Panel } from '@/components/page'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ContactActions } from '@/features/customers/contact-actions'
import { RelatedPanel } from '@/features/customers/related-panel'
import { InteractionTimeline } from '@/features/interactions/timeline'
import { TaskForm } from '@/features/tasks/task-form'
import { TaskRow } from '@/features/tasks/task-row'
import { api } from '@/lib/api'
import { ago, dateTime, phone as formatPhone } from '@/lib/format'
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
        <Panel>
          <ListSkeleton />
        </Panel>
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
  const converted = status === 'Converted'
  const discarded = status === 'Discarded'

  return (
    <Page
      title={lead.name}
      description={[lead.company, sourceLabel[lead.source], `chegou ${ago(lead.createdAt)}`]
        .filter(Boolean)
        .join(' · ')}
      actions={
        <>
          {!converted && !discarded && (
            <Button onClick={() => setConverting(true)}>Converter em cliente</Button>
          )}
          <Button variant="outline" onClick={() => setEditing(true)}>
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
      <Panel>
        {converted ? (
          <Notice text="Este lead já virou cliente. O histórico continua por lá.">
            {lead.customer && (
              <Button asChild>
                <Link to={`/app/clientes/${lead.customer.id}`}>Abrir {lead.customer.name}</Link>
              </Button>
            )}
          </Notice>
        ) : discarded ? (
          <Notice text="Lead descartado. Reabra se o interesse voltar.">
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
        <div className="flex flex-col gap-5 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
          <div className="min-w-0">
            <p className="mb-3 font-bold">Falar com {lead.name}</p>
            {lead.phone || lead.email ? (
              <ContactActions phone={lead.phone} email={lead.email} />
            ) : (
              <Button variant="outline" onClick={() => setEditing(true)}>
                Adicionar telefone ou e-mail
              </Button>
            )}
          </div>
          {lead.estimatedValue !== null && (
            <dl>
              <dt className="mb-1.5 text-sm text-muted-foreground">Valor estimado</dt>
              <dd>
                <PosterMoney value={lead.estimatedValue} className="text-4xl sm:text-5xl" />
              </dd>
            </dl>
          )}
        </div>
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_23rem] lg:grid-rows-[auto_1fr] lg:items-start">
        <div className="min-w-0 lg:col-start-2">
          <LeadTasks lead={lead} />
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          {converted && lead.customer ? (
            <InteractionTimeline customerId={lead.customer.id} />
          ) : (
            <InteractionTimeline leadId={lead.id} />
          )}
        </div>
        <div className="min-w-0 lg:col-start-2">
          <Details lead={lead} />
        </div>
      </div>

      {editing && <LeadForm lead={lead} onOpenChange={setEditing} />}
      {converting && <ConvertDialog lead={lead} onOpenChange={setConverting} />}
      {dialog}
    </Page>
  )
}

function Notice({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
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
    <ol aria-label="Situação do lead" className="grid grid-cols-4 divide-x border-b">
      {steps.map((step, index) => (
        <li key={step}>
          <button
            type="button"
            disabled={busy}
            aria-current={index === current ? 'step' : undefined}
            onClick={() => index !== current && onSelect(step)}
            className={cn(
              'flex h-12 w-full items-center justify-center gap-1.5 px-1 text-xs font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:text-sm',
              index === current
                ? 'bg-brand text-brand-foreground'
                : index < current
                  ? 'text-foreground hover:bg-accent'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            {index < current && <Check aria-hidden className="size-4 max-sm:hidden" />}
            {leadStatusLabel[step]}
          </button>
        </li>
      ))}
    </ol>
  )
}

function LeadTasks({ lead }: { lead: Lead }) {
  const [task, setTask] = useState<Task | 'new' | null>(null)
  const params = { leadId: lead.id, view: 'open', pageSize: 100 }
  const query = useQuery({
    queryKey: ['tasks', params],
    queryFn: () => api.get<Paged<Task>>('/tasks', params),
    select: ({ items }) => items,
  })
  return (
    <>
      <RelatedPanel
        title="Tarefas abertas"
        addLabel="Nova"
        onAdd={() => setTask('new')}
        query={query}
        empty="Nada pendente. Crie uma tarefa para não perder o retorno."
      >
        {(items) => items.map((item) => <TaskRow key={item.id} task={item} onEdit={setTask} />)}
      </RelatedPanel>
      {task && (
        <TaskForm
          open
          onOpenChange={(open) => !open && setTask(null)}
          task={task === 'new' ? undefined : task}
          defaults={{ lead: { id: lead.id, name: lead.name } }}
        />
      )}
    </>
  )
}

function Details({ lead }: { lead: Lead }) {
  const rows: [string, string | null | undefined][] = [
    ['Empresa', lead.company],
    ['Telefone', formatPhone(lead.phone)],
    ['E-mail', lead.email],
    ['Origem', sourceLabel[lead.source]],
    ['Responsável', lead.owner?.name],
    ['Cadastrado em', dateTime(lead.createdAt)],
    ['Observações', lead.notes],
  ]
  return (
    <Panel title="Dados do lead">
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
