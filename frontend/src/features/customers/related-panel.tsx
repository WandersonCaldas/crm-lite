import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { ListSkeleton, LoadError, Panel } from '@/components/page'
import { Button } from '@/components/ui/button'

/** Lista curta de registros ligados ao cliente ou lead, com atalho para criar outro. */
export function RelatedPanel<T>({
  title,
  addLabel,
  onAdd,
  query,
  empty,
  children,
}: {
  title: string
  addLabel: string
  onAdd: () => void
  query: Pick<UseQueryResult<T[]>, 'data' | 'error' | 'refetch'>
  empty: string
  children: (items: T[]) => ReactNode
}) {
  return (
    <Panel
      title={title}
      action={
        <Button variant="ghost" size="sm" className="-mr-2" onClick={onAdd}>
          <Plus /> {addLabel}
        </Button>
      }
    >
      {query.data ? (
        query.data.length ? (
          <ul className="divide-y">{children(query.data)}</ul>
        ) : (
          <p className="px-4 py-4 text-sm text-muted-foreground">{empty}</p>
        )
      ) : query.error ? (
        <div className="p-4">
          <LoadError error={query.error} retry={() => query.refetch()} />
        </div>
      ) : (
        <ListSkeleton rows={2} />
      )}
    </Panel>
  )
}
