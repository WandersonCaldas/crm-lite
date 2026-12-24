import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { api } from '@/lib/api'
import { useDebounced } from '@/lib/hooks'
import type { SearchResult } from '@/lib/types'

const groups: { kind: SearchResult['kind']; label: string; path: string }[] = [
  { kind: 'Customer', label: 'Clientes', path: '/app/clientes/' },
  { kind: 'Contact', label: 'Contatos', path: '/app/clientes/' },
  { kind: 'Opportunity', label: 'Oportunidades', path: '/app/oportunidades/' },
  { kind: 'Lead', label: 'Leads', path: '/app/leads/' },
]

export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [text, setText] = useState('')
  const term = useDebounced(text.trim(), 200)
  const navigate = useNavigate()
  const { data, isFetching } = useQuery({
    queryKey: ['search', term],
    queryFn: () => api.get<SearchResult[]>('/search', { q: term }),
    enabled: open && term.length >= 2,
  })

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onOpenChange(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onOpenChange])

  const close = () => {
    onOpenChange(false)
    setText('')
  }
  return (
    <Dialog open={open} onOpenChange={(value) => (value ? onOpenChange(true) : close())}>
      <DialogContent
        showCloseButton={false}
        className="top-4 max-w-[calc(100%-1rem)] translate-y-0 gap-0 overflow-hidden p-0 sm:top-[12vh] sm:max-w-xl sm:p-0"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Buscar</DialogTitle>
          <DialogDescription>Encontre clientes, contatos, oportunidades e leads.</DialogDescription>
        </DialogHeader>
        <Command shouldFilter={false} className="bg-transparent">
          <CommandInput
            className="h-14 text-base"
            placeholder="Cliente, contato, oportunidade ou lead"
            value={text}
            onValueChange={setText}
          />
          <CommandList className="max-h-[60vh]">
            {term.length < 2 ? (
              <p className="px-4 py-6 text-sm text-muted-foreground">Digite pelo menos duas letras.</p>
            ) : (
              !data?.length && (
                <p className="px-4 py-6 text-sm text-muted-foreground">
                  {isFetching ? 'Buscando...' : `Nada encontrado para "${term}".`}
                </p>
              )
            )}
            {groups.map(({ kind, label, path }) => {
              const items = data?.filter((item) => item.kind === kind) ?? []
              if (!items.length) return null
              return (
                <CommandGroup key={kind} heading={label}>
                  {items.map((item, index) => (
                    <CommandItem
                      key={`${kind}-${item.id}-${index}`}
                      value={`${kind}-${item.id}-${index}`}
                      className="flex-col items-start gap-0 py-2.5"
                      onSelect={() => {
                        navigate(path + item.id)
                        close()
                      }}
                    >
                      <span className="font-semibold">{item.title}</span>
                      {item.subtitle && <span className="text-sm text-muted-foreground">{item.subtitle}</span>}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )
            })}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
