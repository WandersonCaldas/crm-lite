import { useQuery } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Plus } from 'lucide-react'
import { OwnerFilter } from '@/components/form'
import { Empty, ListSkeleton, LoadError, Page, Pagination, Panel, SearchInput } from '@/components/page'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { due, isPast } from '@/lib/format'
import { useCenteredChild, useCreateParam, useDebounced, useFilters, useItemParam } from '@/lib/hooks'
import { useMe } from '@/lib/query'
import type { Task, TaskPage, TaskView } from '@/lib/types'
import { cn } from '@/lib/utils'
import { groupByDay } from './group'
import { QuickTask } from './quick-task'
import { TaskForm } from './task-form'
import { TaskRow } from './task-row'

const tabs: { param: string; view: TaskView; label: string; headline: string; empty: string }[] = [
  { param: '', view: 'today', label: 'Hoje', headline: 'para hoje', empty: 'Nada para hoje' },
  { param: 'atrasadas', view: 'overdue', label: 'Atrasadas', headline: 'com atraso', empty: 'Nenhuma tarefa atrasada' },
  { param: 'proximas', view: 'upcoming', label: 'Próximas', headline: 'pela frente', empty: 'Nenhuma tarefa para os próximos dias' },
  { param: 'abertas', view: 'open', label: 'Todas abertas', headline: 'em aberto', empty: 'Nenhuma tarefa aberta' },
  { param: 'concluidas', view: 'done', label: 'Concluídas', headline: 'concluídas', empty: 'Nenhuma tarefa concluída ainda' },
]
/** O padrão são as minhas tarefas, então "de todos" precisa de um valor próprio na URL. */
const everyone = 'todos'

/** Dia em letra de cartaz na margem; as tarefas correm ao lado, como em agenda de papel. */
function DayMark({ day, late }: { day: string | null; late: boolean }) {
  if (!day) return <h2 className="text-lg font-bold">Sem prazo</h2>
  const value = parseISO(day)
  const relative = due(day)
  return (
    <h2 className={cn('flex items-baseline gap-2 sm:block', late && 'text-danger')}>
      <span className="poster text-[2.75rem]">{format(value, 'd')}</span>
      <span className="text-sm font-semibold whitespace-nowrap sm:mt-1 sm:block">
        {format(value, "EEE, MMM", { locale: ptBR })}
      </span>
      {(late || ['hoje', 'amanhã', 'ontem'].includes(relative)) && (
        <span className="text-sm">{relative}</span>
      )}
    </h2>
  )
}

export default function TasksPage() {
  const { data: me } = useMe()
  const { filters, setFilter, page, setPage } = useFilters(['visao', 'responsavel', 'busca'])
  const search = useDebounced(filters.busca)
  const tab = tabs.find(({ param }) => param === filters.visao) ?? tabs[0]
  const ownerId = filters.responsavel === everyone ? '' : filters.responsavel || (me?.id ?? '')

  const params = { view: tab.view, search, ownerId, page, pageSize: 50 }
  const { data, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['tasks', params],
    queryFn: () => api.get<TaskPage>('/tasks', params),
    // Trocar de aba mantém as contagens; só a lista volta a carregar.
    placeholderData: (previous) => previous,
  })
  const fresh = !!data && !isPlaceholderData
  const [creating, setCreating] = useCreateParam()
  const { item, error: itemError, setItem } = useItemParam<Task>('tasks', data?.items)

  const countOf = (view: TaskView) => {
    if (view !== 'done') return data?.counts[view]
    return tab.view === 'done' && fresh ? data?.total : undefined
  }

  const count = countOf(tab.view)
  const strip = useCenteredChild<HTMLElement>(tabs.indexOf(tab))

  return (
    <Page
      documentTitle="Tarefas"
      title={
        count === undefined ? (
          'Tarefas'
        ) : count === 0 ? (
          tab.empty
        ) : (
          <>
            <span
              className={cn(
                'text-[4.5rem] sm:text-[6rem]',
                tab.view === 'overdue' && count > 0 && 'text-danger',
              )}
            >
              {count}
            </span>{' '}
            {tab.headline}
          </>
        )
      }
      actions={
        <Button className="max-lg:hidden" onClick={() => setCreating(true)}>
          <Plus /> Nova tarefa
        </Button>
      }
    >
      <div className="mb-3 flex flex-wrap gap-2">
        <SearchInput
          value={filters.busca}
          onChange={(value) => setFilter('busca', value)}
          placeholder="Buscar tarefa"
        />
        <OwnerFilter
          value={ownerId}
          onChange={(value) => setFilter('responsavel', value === me?.id ? '' : value || everyone)}
        />
      </div>

      <nav
        ref={strip}
        aria-label="Situação das tarefas"
        className="-mx-4 flex overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0"
      >
        {tabs.map(({ param, view, label }) => {
          const total = countOf(view)
          return (
            <button
              key={view}
              type="button"
              aria-current={view === tab.view ? 'true' : undefined}
              onClick={() => setFilter('visao', param)}
              className={cn(
                'flex h-11 shrink-0 items-center gap-1.5 rounded-t-md border-b-4 border-transparent px-3 text-muted-foreground hover:text-foreground',
                view === tab.view && 'border-brand font-bold text-foreground',
              )}
            >
              {label}
              {total !== undefined && (
                <span
                  className={cn('tabular text-sm', view === 'overdue' && total > 0 && 'font-bold text-danger')}
                >
                  {total}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {itemError && (
        <div className="mb-3">
          <LoadError error={itemError} />
        </div>
      )}

      <Panel className="rounded-none border-0 border-t-2 border-foreground max-sm:-mx-4">
        {tab.view !== 'done' && <QuickTask ownerId={ownerId || undefined} />}
        {error && !fresh ? (
          <LoadError error={error} retry={refetch} />
        ) : !fresh ? (
          <ListSkeleton />
        ) : data.items.length === 0 ? (
          <Empty
            title={
              search
                ? 'Nenhuma tarefa com essa busca'
                : tab.view === 'done'
                  ? 'O que você concluir aparece aqui'
                  : 'Lembrou de algo?'
            }
            action={
              search ? (
                <Button variant="outline" onClick={() => setFilter('busca', '')}>
                  Limpar busca
                </Button>
              ) : (
                tab.view === 'today' &&
                data.counts.upcoming > 0 && (
                  <Button variant="outline" onClick={() => setFilter('visao', 'proximas')}>
                    Ver próximas
                  </Button>
                )
              )
            }
          >
            {!search && tab.view !== 'done' && 'Escreva na linha acima e tecle Enter.'}
          </Empty>
        ) : (
          groupByDay(data.items, tab.view === 'done' ? 'completedAt' : 'dueDate').map(({ day, tasks }) => (
            <section key={day ?? 'sem-prazo'} className="border-b last:border-b-0 sm:flex">
              {tab.view !== 'today' && (
                <div className="px-4 pt-3 sm:w-36 sm:shrink-0 sm:pb-3">
                  <DayMark day={day} late={tab.view !== 'done' && !!day && isPast(day)} />
                </div>
              )}
              <ul className="min-w-0 flex-1 divide-y sm:py-1">
                {tasks.map((task) => (
                  <TaskRow key={task.id} task={task} hideDate onEdit={({ id }) => setItem(id)} />
                ))}
              </ul>
            </section>
          ))
        )}
        {fresh && (
          <Pagination page={page} pageSize={data.pageSize} total={data.total} onChange={setPage} />
        )}
      </Panel>

      <TaskForm open={creating} onOpenChange={setCreating} />
      {item && <TaskForm open onOpenChange={(open) => !open && setItem(null)} task={item} />}
    </Page>
  )
}
