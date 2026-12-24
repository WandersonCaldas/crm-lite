import { Flag } from 'lucide-react'
import { Link } from 'react-router'
import { Checkbox } from '@/components/ui/checkbox'
import { date, due, isPast } from '@/lib/format'
import { useMe } from '@/lib/query'
import type { Task } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useToggleTask } from './use-toggle-task'

const linkOf = ({ opportunity, customer, lead }: Task) => {
  if (opportunity) return { to: `/app/oportunidades/${opportunity.id}`, name: opportunity.name }
  if (customer) return { to: `/app/clientes/${customer.id}`, name: customer.name }
  if (lead) return { to: `/app/leads/${lead.id}`, name: lead.name }
  return null
}

export function TaskRow({
  task,
  onEdit,
  hideLink,
  hideDate,
}: {
  task: Task
  onEdit: (task: Task) => void
  /** Quando a tela já é a do cliente, lead ou oportunidade. */
  hideLink?: boolean
  /** Quando a lista já está agrupada por dia. */
  hideDate?: boolean
}) {
  const { data: me } = useMe()
  const toggle = useToggleTask(task.id)
  const done = toggle.isPending ? toggle.variables : task.isDone
  const late = !done && !!task.dueDate && isPast(task.dueDate)
  const link = hideLink ? null : linkOf(task)
  const owner = task.owner?.id === me?.id ? null : task.owner
  return (
    <li className="flex items-start gap-1 pr-4 pl-1 hover:bg-accent/50">
      <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
        <Checkbox
          className="size-5"
          checked={done}
          disabled={toggle.isPending}
          onCheckedChange={(checked) => toggle.mutate(checked === true)}
          aria-label={done ? `Reabrir: ${task.title}` : `Concluir: ${task.title}`}
        />
      </label>
      <div className="min-w-0 flex-1 py-1.5">
        <button
          type="button"
          onClick={() => onEdit(task)}
          className={cn(
            'block min-h-8 w-full rounded-sm text-left text-base leading-snug font-semibold max-sm:min-h-9 break-words hover:underline',
            done && 'font-normal text-muted-foreground line-through',
          )}
        >
          {task.title}
        </button>
        {(link || owner || (task.priority === 'High' && !done)) && (
          <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
            {task.priority === 'High' && !done && (
              <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                <Flag className="size-3.5" aria-hidden /> Prioridade alta
              </span>
            )}
            {link && (
              <Link to={link.to} className="max-w-full truncate py-1 text-link max-sm:py-2 hover:underline">
                {link.name}
              </Link>
            )}
            {owner && <span className="truncate">{owner.name}</span>}
          </p>
        )}
      </div>
      {hideDate ? null : task.isDone && task.completedAt ? (
        <time dateTime={task.completedAt} className="tabular shrink-0 py-2.5 text-sm text-muted-foreground">
          {date(task.completedAt)}
        </time>
      ) : (
        task.dueDate && (
          <time
            dateTime={task.dueDate}
            title={date(task.dueDate)}
            className={cn(
              'shrink-0 py-2.5 text-sm text-muted-foreground',
              late && 'font-semibold text-danger',
            )}
          >
            {late ? `venceu ${due(task.dueDate)}` : due(task.dueDate)}
          </time>
        )
      )}
    </li>
  )
}
