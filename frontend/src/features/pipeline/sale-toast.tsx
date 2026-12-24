import { toast } from 'sonner'
import { PosterMoney } from '@/components/money'
import type { Opportunity } from '@/lib/types'

/** Venda ganha é o melhor momento do sistema: ganha um cartaz, não um aviso comum. */
export function announceSale({ title, value, customer }: Opportunity) {
  toast.custom(
    () => (
      <div className="w-[min(22rem,calc(100vw-2rem))] rounded-sm bg-[#17181c] px-5 pt-4 pb-3.5 text-white shadow-xl dark:bg-brand dark:text-brand-foreground">
        <p className="poster text-3xl">Vendido</p>
        <PosterMoney value={value} className="mt-1 text-[3.5rem] text-brand dark:text-brand-foreground" />
        <p className="mt-2 border-t border-current/30 pt-2 leading-snug font-semibold break-words">
          {title}
        </p>
        <p className="truncate text-sm">{customer.name}</p>
      </div>
    ),
    { duration: 5000 },
  )
}
