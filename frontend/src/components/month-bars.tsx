import { useState } from 'react'
import { money, moneyShort, monthLong, monthShort, plural } from '@/lib/format'
import { cn } from '@/lib/utils'

export type MonthPoint = { month: string; value: number; count: number }

/** Vendas ganhas por mês. A coluna do período em destaque usa o amarelo da marca com contorno. */
export function MonthBars({
  data,
  highlight,
  onBrand,
  className,
}: {
  data: MonthPoint[]
  highlight?: string
  /** Sobre o fundo amarelo, que é igual nos dois temas. */
  onBrand?: boolean
  className?: string
}) {
  const muted = onBrand ? 'text-brand-foreground/80' : 'text-muted-foreground'
  const [active, setActive] = useState<string | null>(null)
  const max = Math.max(...data.map((point) => point.value), 1)
  const shown = data.find((point) => point.month === (active ?? highlight)) ?? data[data.length - 1]
  const best = data.reduce((a, b) => (b.value > a.value ? b : a), data[0])

  return (
    <figure className={className}>
      <figcaption className="mb-4 flex min-h-10 flex-wrap items-baseline gap-x-3" aria-live="off">
        {onBrand && !active ? (
          <span className="text-lg font-bold">Últimos 12 meses</span>
        ) : (
          <>
            <span className="poster tabular text-2xl">{money(shown.value)}</span>
        <span className={cn('text-sm', muted)}>
          {monthLong(shown.month)}, {plural(shown.count, 'venda', 'vendas')}
        </span>
          </>
        )}
      </figcaption>
      <div aria-hidden className={cn('flex h-44 items-end border-b', onBrand ? 'border-brand-foreground' : 'border-input')} onMouseLeave={() => setActive(null)}>
        {data.map((point) => (
          <div
            key={point.month}
            onMouseEnter={() => setActive(point.month)}
            onClick={() => setActive(point.month)}
            className="flex h-full flex-1 flex-col items-center justify-end px-px sm:px-1"
          >
            {point === best && point.value > 0 && (
              <span className={cn('tabular mb-1 text-xs whitespace-nowrap', muted)}>
                {moneyShort(point.value)}
              </span>
            )}
            <div
              style={{ height: `${(point.value / max) * 84}%` }}
              className={cn(
                'w-full rounded-t-[3px] transition-opacity',
                data.length > 6 ? 'max-w-8' : 'max-w-16',
                onBrand
                  ? point.month === highlight
                    ? 'border-2 border-b-0 border-brand-foreground bg-white'
                    : 'bg-brand-foreground'
                  : point.month === highlight
                    ? 'border-2 border-b-0 border-foreground bg-brand dark:border-brand'
                    : 'bg-bar',
                active && active !== point.month && 'opacity-45',
              )}
            />
          </div>
        ))}
      </div>
      <div aria-hidden className={cn('flex pt-1.5 text-xs', muted)}>
        {data.map((point, index) => (
          <span
            key={point.month}
            className={cn(
              'flex-1 text-center',
              data.length > 8 && (data.length - 1 - index) % 2 && 'max-sm:invisible',
              data.length > 14 && (data.length - 1 - index) % 3 && 'invisible',
              point.month === highlight && cn('font-bold', onBrand ? 'text-brand-foreground' : 'text-foreground'),
            )}
          >
            {monthShort(point.month)}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Vendas ganhas por mês</caption>
        <thead>
          <tr>
            <th scope="col">Mês</th>
            <th scope="col">Valor</th>
            <th scope="col">Vendas</th>
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr key={point.month}>
              <th scope="row">{monthLong(point.month)}</th>
              <td>{money(point.value)}</td>
              <td>{point.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
