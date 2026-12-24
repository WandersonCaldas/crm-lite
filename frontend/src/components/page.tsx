import { useEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, CircleAlert, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useTitle } from '@/lib/hooks'
import type { StageColor } from '@/lib/types'
import { cn } from '@/lib/utils'
import { initials } from '@/lib/format'

/** Moldura de toda página: título de cartaz à esquerda e ações à direita. */
export function Page({
  title,
  documentTitle,
  description,
  actions,
  wide,
  children,
}: {
  title: ReactNode
  /** Obrigatório quando `title` não é texto. */
  documentTitle?: string
  description?: ReactNode
  actions?: ReactNode
  /** Ocupa toda a largura (funil, agenda). */
  wide?: boolean
  children: ReactNode
}) {
  useTitle(documentTitle ?? (typeof title === 'string' ? title : 'CRM Lite'))
  return (
    <div className={cn('mx-auto w-full px-4 pt-5 pb-10 sm:px-6 sm:pt-7', !wide && 'max-w-7xl')}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="poster text-[2.25rem] text-balance sm:text-[2.75rem]">{title}</h1>
          {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  )
}

/** Bloco de conteúdo com título. Use só quando o conteúdo precisa de uma superfície própria. */
export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('rounded-md border bg-card', className)}>
      {(title || action) && (
        <div className="flex min-h-12 items-center justify-between gap-3 border-b px-4 py-2">
          <h2 className="font-bold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** Marcador de etapa ou situação: a cor sempre vem acompanhada do nome. */
export function Tag({
  color,
  children,
  className,
}: {
  color: StageColor
  children: ReactNode
  className?: string
}) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-sm whitespace-nowrap', className)}>
      <span
        aria-hidden
        className="size-2.5 shrink-0 rounded-[2px]"
        style={{ background: `var(--stage-${color})` }}
      />
      {children}
    </span>
  )
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      title={name}
      aria-label={name}
      role="img"
      className={cn(
        'inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-[0.6875rem] font-bold text-secondary-foreground',
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}

/**
 * O texto digitado fica local e só sai depois de uma pausa: o roteador atualiza a URL
 * em transição, o que faria um campo ligado direto a ela perder letras e acentos.
 */
export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  className?: string
}) {
  const [draft, setDraft] = useState(value)
  const [seen, setSeen] = useState(value)
  const [sent, setSent] = useState(value)
  if (value !== seen) {
    setSeen(value)
    setSent(value)
    if (value !== sent) setDraft(value)
  }
  useEffect(() => {
    if (draft === value) return
    const id = setTimeout(() => {
      setSent(draft)
      onChange(draft)
    }, 250)
    return () => clearTimeout(id)
  }, [draft, value, onChange])

  return (
    <div className={cn('relative w-full sm:w-72', className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className="bg-card pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
      />
      {draft && (
        <button
          type="button"
          aria-label="Limpar busca"
          onClick={() => {
            setDraft('')
            onChange('')
          }}
          className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}

/** Estado vazio: diz o que falta e oferece o próximo passo. */
export function Empty({
  title,
  children,
  action,
  large,
  className,
}: {
  title: string
  children?: ReactNode
  action?: ReactNode
  /** Tela inteira vazia: o título vira cartaz e alinha com a página. */
  large?: boolean
  className?: string
}) {
  return (
    <div
      className={cn('flex flex-col items-start gap-1 px-4 py-8 sm:px-6', large && 'gap-3 px-0 py-10 sm:px-0 sm:py-14', className)}
    >
      <p className={large ? 'poster max-w-xl text-4xl text-balance sm:text-5xl' : 'font-bold'}>{title}</p>
      {children && (
        <p className={cn('max-w-prose text-muted-foreground', !large && 'text-sm')}>{children}</p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

export function LoadError({ error, retry }: { error: Error; retry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-md border bg-card p-5">
      <p className="flex items-center gap-2 font-medium">
        <CircleAlert className="size-5 text-danger" aria-hidden /> {error.message}
      </p>
      {retry && (
        <Button variant="outline" onClick={retry}>
          Tentar de novo
        </Button>
      )}
    </div>
  )
}

export function ListSkeleton({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('divide-y', className)} aria-busy="true" aria-label="Carregando">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="ml-auto h-4 w-1/5" />
        </div>
      ))}
    </div>
  )
}

export function Pagination({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number
  pageSize: number
  total: number
  onChange: (page: number) => void
}) {
  if (total <= pageSize) return null
  const pages = Math.ceil(total / pageSize)
  const first = (page - 1) * pageSize + 1
  return (
    <nav aria-label="Paginação" className="flex items-center justify-between gap-3 border-t px-4 py-2">
      <p className="tabular text-sm text-muted-foreground">
        {first}–{Math.min(total, page * pageSize)} de {total.toLocaleString('pt-BR')}
      </p>
      <div className="flex gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Página anterior"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Próxima página"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </nav>
  )
}
