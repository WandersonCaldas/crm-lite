import { Tag } from '@/components/page'
import { useCenteredChild } from '@/lib/hooks'
import type { BoardStage } from '@/lib/types'
import { cn } from '@/lib/utils'

/** Seletor de etapa do celular, onde o quadro mostra uma coluna por vez. */
export function StageStrip({
  stages,
  current,
  onSelect,
}: {
  stages: BoardStage[]
  current: number
  onSelect: (index: number) => void
}) {
  const strip = useCenteredChild<HTMLElement>(current)
  return (
    <nav
      ref={strip}
      aria-label="Etapas do funil"
      className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-4 flex overflow-x-auto bg-background px-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:hidden"
    >
      {stages.map((stage, index) => (
        <button
          key={stage.id}
          type="button"
          aria-current={index === current ? 'true' : undefined}
          onClick={() => onSelect(index)}
          className={cn(
            'flex h-11 shrink-0 items-center gap-1.5 border-b-4 border-transparent px-3',
            index === current ? 'border-brand font-bold' : 'text-muted-foreground',
          )}
        >
          <Tag color={stage.color}>{stage.name}</Tag>
          <span className="tabular text-sm">{stage.count}</span>
        </button>
      ))}
    </nav>
  )
}
