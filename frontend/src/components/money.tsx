import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

const parts = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Dinheiro em letra de cartaz: "R$" e centavos pequenos no alto, reais em destaque. */
export function PosterMoney({
  value,
  className,
  style,
}: {
  value: number
  className?: string
  style?: CSSProperties
}) {
  const [whole, cents] = parts.format(value).split(',')
  return (
    <span className={cn('poster inline-flex items-start whitespace-nowrap', className)} style={style}>
      <span className="sr-only">{`R$ ${whole},${cents}`}</span>
      <span aria-hidden className="mt-[0.12em] mr-[0.18em] text-[max(0.4em,0.6875rem)] leading-none">
        R$
      </span>
      <span aria-hidden className="self-baseline">{whole}</span>
      <span aria-hidden className="mt-[0.12em] ml-[0.08em] text-[max(0.4em,0.6875rem)] leading-none">
        ,{cents}
      </span>
    </span>
  )
}
