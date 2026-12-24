import { useState, type ReactNode } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { SearchInput } from '@/components/page'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Filtro sem moldura: o texto é o controle. */
export const plainFilter =
  'border-0 bg-transparent px-0 font-semibold shadow-none hover:underline hover:underline-offset-4 max-sm:w-full dark:bg-transparent dark:hover:bg-transparent'

/** Busca em destaque e filtros ao lado; no celular os filtros ficam recolhidos sob um botão. */
export function FilterBar({
  search,
  onSearch,
  placeholder,
  activeCount,
  children,
}: {
  search: string
  onSearch: (value: string) => void
  placeholder: string
  activeCount: number
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
      <div className="flex w-full items-center gap-2 md:w-88">
        <SearchInput value={search} onChange={onSearch} placeholder={placeholder} className="flex-1 sm:w-auto" />
        <Button
          variant="outline"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="sm:hidden"
          aria-label={activeCount ? `Filtros, ${activeCount} em uso` : 'Filtros'}
        >
          <SlidersHorizontal /> {activeCount > 0 && <span className="tabular font-bold">{activeCount}</span>}
        </Button>
      </div>
      <div
        className={cn('grid w-full grid-cols-1 divide-y sm:flex sm:w-auto sm:gap-6 sm:divide-y-0', !open && 'max-sm:hidden')}
      >
        {children}
      </div>
    </div>
  )
}
