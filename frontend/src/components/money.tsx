import { cn } from '@/lib/utils'

const parts = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Dinheiro em letra de cartaz: "R$" e centavos pequenos no alto, reais em destaque. */
export function PosterMoney({ value, className }: { value: number; className?: string }) {
  const [whole, cents] = parts.format(value).split(',')
  return (
    <span className={cn('poster inline-flex items-start whitespace-nowrap', className)}>
      <span className="sr-only">{`R$ ${whole},${cents}`}</span>
      <span aria-hidden className="mt-[0.12em] mr-[0.18em] text-[0.4em] leading-none">
        R$
      </span>
      <span aria-hidden>{whole}</span>
      <span aria-hidden className="mt-[0.12em] ml-[0.08em] text-[0.4em] leading-none">
        ,{cents}
      </span>
    </span>
  )
}
