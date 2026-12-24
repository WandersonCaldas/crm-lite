import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { api } from '@/lib/api'
import { due, time } from '@/lib/format'
import type { NotificationItem } from '@/lib/types'
import { cn } from '@/lib/utils'

const describe = (item: NotificationItem) => {
  switch (item.kind) {
    case 'TaskOverdue':
      return `Tarefa atrasada${item.when ? `, venceu ${due(item.when)}` : ''}`
    case 'TaskReminder':
      return `Lembrete${item.when ? ` das ${time(item.when)}` : ''}`
    case 'TaskToday':
      return 'Tarefa para hoje'
    case 'Appointment':
      return item.when ? `Compromisso ${due(item.when)} às ${time(item.when)}` : 'Compromisso'
  }
}
const supported = 'Notification' in window

/** Sino do topo. Com permissão, também avisa pelo sistema enquanto o CRM estiver aberto. */
export function Notifications() {
  const [open, setOpen] = useState(false)
  const [permission, setPermission] = useState(supported ? Notification.permission : 'denied')
  const seen = useRef<Set<string> | null>(null)
  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<{ count: number; items: NotificationItem[] }>('/notifications'),
    refetchInterval: 60_000,
  })

  useEffect(() => {
    if (!data) return
    // Na primeira carga só registra o que já existe, para não disparar uma rajada de avisos.
    if (seen.current && permission === 'granted') {
      for (const item of data.items) {
        if (seen.current.has(item.key)) continue
        navigator.serviceWorker?.getRegistration().then((registration) =>
          registration?.showNotification(item.title, {
            body: describe(item),
            tag: item.key,
            icon: '/icon-192.png',
          }),
        )
      }
    }
    seen.current = new Set(data.items.map((item) => item.key))
  }, [data, permission])

  const count = data?.count ?? 0
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={count ? `Avisos: ${count}` : 'Avisos'}
          className="relative hover:bg-shell-hover hover:text-current dark:hover:bg-shell-hover"
        >
          <Bell className="size-5" />
          {count > 0 && (
            <span className="tabular absolute top-1 right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#b81f18] px-1 text-[0.6875rem] font-bold text-white">
              {count > 99 ? '99+' : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-1rem))] p-0">
        <h2 className="border-b px-4 py-3 font-bold">Avisos</h2>
        {data?.items.length ? (
          <ul className="max-h-96 divide-y overflow-y-auto">
            {data.items.map((item) => (
              <li key={item.key}>
                <Link
                  to={
                    item.kind === 'Appointment'
                      ? `/app/agenda?item=${item.entityId}`
                      : `/app/tarefas?item=${item.entityId}`
                  }
                  onClick={() => setOpen(false)}
                  className="block px-4 py-3 hover:bg-accent"
                >
                  <span className="block font-semibold">{item.title}</span>
                  <span
                    className={cn(
                      'text-sm text-muted-foreground',
                      item.kind === 'TaskOverdue' && 'font-medium text-danger',
                    )}
                  >
                    {describe(item)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-6 text-sm text-muted-foreground">
            Nada pendente. Tarefas do dia, lembretes e compromissos das próximas 24 horas aparecem aqui.
          </p>
        )}
        {supported && permission === 'default' && (
          <div className="border-t p-2">
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => Notification.requestPermission().then(setPermission)}
            >
              Avisar também neste aparelho
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
