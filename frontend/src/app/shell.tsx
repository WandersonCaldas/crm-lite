import { Suspense, useState } from 'react'
import {
  CalendarDays,
  ChartColumn,
  CircleCheck,
  Building2,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Plus,
  Search,
  Settings,
  SquareKanban,
  Sun,
  Sunrise,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { BrandLogo } from '@/components/logo'
import { Avatar } from '@/components/page'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { api } from '@/lib/api'
import { useTheme, type Theme } from '@/lib/hooks'
import { queryClient, useMe } from '@/lib/query'
import { cn } from '@/lib/utils'
import { Notifications } from './notifications'
import { SearchDialog } from './search'

type Item = { to: string; label: string; icon: LucideIcon }
const nav: Item[] = [
  { to: '/app', label: 'Hoje', icon: Sunrise },
  { to: '/app/funil', label: 'Funil', icon: SquareKanban },
  { to: '/app/leads', label: 'Leads', icon: UserPlus },
  { to: '/app/clientes', label: 'Clientes', icon: Building2 },
  { to: '/app/agenda', label: 'Agenda', icon: CalendarDays },
  { to: '/app/tarefas', label: 'Tarefas', icon: CircleCheck },
  { to: '/app/relatorios', label: 'Relatórios', icon: ChartColumn },
]
const settings: Item = { to: '/app/configuracoes', label: 'Configurações', icon: Settings }
const creatable = [
  { to: '/app/funil?novo=1', label: 'Oportunidade' },
  { to: '/app/leads?novo=1', label: 'Lead' },
  { to: '/app/clientes?novo=1', label: 'Cliente' },
  { to: '/app/tarefas?novo=1', label: 'Tarefa' },
  { to: '/app/agenda?novo=1', label: 'Compromisso' },
]

export function Shell() {
  const [searching, setSearching] = useState(false)
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-md bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-30 bg-shell pt-[env(safe-area-inset-top)] text-shell-foreground dark:border-b">
        <div className="flex h-14 items-center gap-2 pr-2 pl-4 sm:px-6 lg:h-16">
          <Link to="/app" aria-label="CRM Lite, início" className="mr-auto rounded-sm lg:mr-6">
            <BrandLogo />
          </Link>
          <nav aria-label="Principal" className="mr-auto hidden h-full items-end gap-0.5 lg:flex">
            {nav.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/app'}
                className={({ isActive }) =>
                  cn(
                    'flex h-14 items-center rounded-t-md px-3 pb-2 font-semibold transition-colors xl:px-4',
                    isActive
                      ? 'bg-background text-foreground dark:bg-brand dark:text-brand-foreground'
                      : 'hover:bg-shell-hover',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <CreateMenu>
            <Button className="hidden lg:inline-flex">
              <Plus /> Criar
            </Button>
          </CreateMenu>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Buscar (Ctrl K)"
            title="Buscar (Ctrl K)"
            className="hover:bg-shell-hover hover:text-current dark:hover:bg-shell-hover"
            onClick={() => setSearching(true)}
          >
            <Search className="size-5" />
          </Button>
          <Notifications />
          <UserMenu />
        </div>
      </header>

      <main id="conteudo" tabIndex={-1} className="flex-1 pb-20 outline-none lg:pb-0">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>

      <BottomBar />
      <SearchDialog open={searching} onOpenChange={setSearching} />
    </div>
  )
}

function CreateMenu({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="min-w-48">
        <DropdownMenuLabel>Criar</DropdownMenuLabel>
        {creatable.map((item) => (
          <DropdownMenuItem key={item.to} className="py-2.5 lg:py-1.5" onSelect={() => navigate(item.to)}>
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function BottomBar() {
  const [open, setOpen] = useState(false)
  const slot =
    'flex h-full flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold text-muted-foreground'
  const link = ({ to, label, icon: Icon }: Item) => (
    <NavLink
      key={to}
      to={to}
      end={to === '/app'}
      className={({ isActive }) =>
        cn(slot, isActive && 'text-foreground [&>span]:bg-brand [&>span]:text-brand-foreground')
      }
    >
      <span className="flex h-7 w-12 items-center justify-center rounded-sm transition-colors">
        <Icon className="size-5" aria-hidden />
      </span>
      {label}
    </NavLink>
  )
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto flex h-16 max-w-lg items-center">
        {link(nav[0])}
        {link(nav[1])}
        <div className="flex flex-1 justify-center">
          <CreateMenu>
            <Button size="icon" aria-label="Criar" className="size-12">
              <Plus className="size-6" />
            </Button>
          </CreateMenu>
        </div>
        {link(nav[4])}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className={slot}>
            <span className="flex h-7 w-12 items-center justify-center">
              <Menu className="size-5" aria-hidden />
            </span>
            Mais
          </SheetTrigger>
          <SheetContent side="bottom" aria-describedby={undefined} className="gap-0 rounded-t-xl pb-6">
            <SheetHeader>
              <SheetTitle>Mais</SheetTitle>
            </SheetHeader>
            <div className="grid grid-cols-1 divide-y border-y">
              {[nav[2], nav[3], nav[5], nav[6], settings].map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    cn('flex h-14 items-center gap-3 px-5 text-base font-semibold', isActive && 'bg-brand-soft')
                  }
                >
                  <Icon className="size-5" aria-hidden /> {label}
                </NavLink>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  )
}

function UserMenu() {
  const { data: me } = useMe()
  const navigate = useNavigate()
  const [theme, setTheme] = useTheme()
  const logout = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => {
      queryClient.clear()
      navigate('/login')
    },
  })
  if (!me) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Sua conta"
        className="flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:size-10"
      >
        <Avatar name={me.name} className="size-9 bg-[#17181c] text-xs text-white dark:bg-secondary" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <span className="block truncate font-bold">{me.name}</span>
          <span className="block truncate text-xs font-normal text-muted-foreground">{me.companyName}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate(settings.to)}>
          <Settings /> Configurações
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs text-muted-foreground">Tema</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as Theme)}>
          <DropdownMenuRadioItem value="light">
            <Sun /> Claro
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon /> Escuro
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor /> Igual ao aparelho
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => logout.mutate()}>
          <LogOut /> Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
