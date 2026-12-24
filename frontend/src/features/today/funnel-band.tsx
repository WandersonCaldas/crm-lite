import { Link } from 'react-router'
import { moneyShort, plural } from '@/lib/format'
import type { Dashboard } from '@/lib/types'

/** O funil como uma faixa só: a largura de cada etapa é a fatia dela no valor em aberto. */
export function FunnelBand({ funnel }: { funnel: Dashboard['funnel'] }) {
  const total = funnel.reduce((sum, stage) => sum + stage.value, 0)
  return (
    <div>
      <div aria-hidden className="flex h-9 gap-0.5 overflow-hidden rounded-sm bg-muted">
        {total > 0 &&
          funnel
            .filter((stage) => stage.value > 0)
            .map((stage) => (
              <div
                key={stage.stageId}
                title={`${stage.name}: ${moneyShort(stage.value)}`}
                style={{ flexGrow: stage.value / total, background: `var(--stage-${stage.color})` }}
                className="min-w-1.5 basis-0"
              />
            ))}
      </div>
      <ul className="mt-3 grid gap-x-6 sm:grid-cols-2 xl:grid-cols-4">
        {funnel.map((stage) => (
          <li key={stage.stageId}>
            <Link
              to={`/app/funil?etapa=${stage.stageId}`}
              className="flex min-h-11 items-baseline gap-2 border-b py-2 hover:bg-accent xl:border-b-0"
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[2px]"
                style={{ background: `var(--stage-${stage.color})` }}
              />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{stage.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {plural(stage.count, 'negócio', 'negócios')}
                </span>
              </span>
              <span className="poster tabular ml-auto text-xl xl:ml-3">{moneyShort(stage.value)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
