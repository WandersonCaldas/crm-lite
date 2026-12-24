import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { ListSkeleton, LoadError } from '@/components/page'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Trecho de ficha: um fio de tinta, o título e o conteúdo direto no fundo, sem caixa. */
export function Section({
  title,
  addLabel,
  onAdd,
  children,
}: {
  title: string
  /** Nome completo da ação, lido por leitores de tela: "Nova tarefa". */
  addLabel?: string
  onAdd?: () => void
  children: ReactNode
}) {
  return (
    <section className="min-w-0 border-t-2 border-foreground">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="font-bold">{title}</h2>
        {onAdd && (
          <Button variant="ghost" size="icon" aria-label={addLabel} title={addLabel} onClick={onAdd}>
            <Plus className="size-5" />
          </Button>
        )}
      </div>
      {children}
    </section>
  )
}

export function QuietNote({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('pb-3 text-sm text-muted-foreground', className)}>{children}</p>
}

/** Encosta a caixa de marcar da `TaskRow` na margem da seção. */
export const taskList = '[&>li]:pr-0 [&>li]:pl-0 [&>li>label]:-ml-3'

/** Seção alimentada por uma consulta: cuida de carregar, falhar e ficar vazia. */
export function QuerySection<T>({
  query,
  empty,
  listClassName,
  children,
  ...section
}: {
  title: string
  addLabel: string
  onAdd: () => void
  query: Pick<UseQueryResult<T[]>, 'data' | 'error' | 'refetch'>
  empty: string
  listClassName?: string
  children: (items: T[]) => ReactNode
}) {
  return (
    <Section {...section}>
      {query.data ? (
        query.data.length ? (
          <ul className={cn('divide-y border-t', listClassName)}>{children(query.data)}</ul>
        ) : (
          <QuietNote>{empty}</QuietNote>
        )
      ) : query.error ? (
        <LoadError error={query.error} retry={() => query.refetch()} />
      ) : (
        <ListSkeleton rows={2} />
      )}
    </Section>
  )
}

/** Dados cadastrais em duas colunas; linhas sem valor somem. */
export function Facts({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="divide-y border-t text-sm">
      {rows.map(
        ([label, value]) =>
          value && (
            <div key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 py-2.5">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="tabular break-words">{value}</dd>
            </div>
          ),
      )}
    </dl>
  )
}
