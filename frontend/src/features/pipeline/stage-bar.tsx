import type { Stage } from '@/lib/types'
import { cn } from '@/lib/utils'

/** Etapas abertas em sequência. Clicar leva a oportunidade para a etapa. */
export function StageBar({
  stages,
  currentId,
  busy,
  onSelect,
}: {
  stages: Stage[]
  currentId: string
  busy: boolean
  onSelect: (stage: Stage) => void
}) {
  const open = stages.filter((stage) => stage.kind === 'Open')
  const current = open.findIndex((stage) => stage.id === currentId)
  return (
    <ol className="flex gap-0.5 overflow-x-auto" aria-label="Etapas">
      {open.map((stage, index) => (
        <li key={stage.id} className="min-w-20 flex-1">
          <button
            type="button"
            disabled={busy || index === current}
            aria-current={index === current ? 'step' : undefined}
            onClick={() => onSelect(stage)}
            className={cn(
              'h-11 w-full truncate px-1.5 text-sm font-semibold [font-stretch:75%] sm:[font-stretch:100%] focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring sm:px-3 sm:text-left sm:text-[0.9375rem]',
              index === current
                ? 'bg-brand text-brand-foreground'
                : index < current
                  ? 'bg-foreground/80 text-background hover:bg-foreground dark:bg-foreground/25 dark:text-foreground dark:hover:bg-foreground/35'
                  : 'bg-secondary text-muted-foreground hover:bg-foreground/15 hover:text-foreground',
            )}
          >
            {stage.name}
          </button>
        </li>
      ))}
    </ol>
  )
}
