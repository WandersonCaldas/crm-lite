import { lazy, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { createBrowserRouter, Navigate, Outlet, useLocation, useRouteError } from 'react-router'
import { LogoMark } from '@/components/logo'
import { LoadError, Page } from '@/components/page'
import { Button } from '@/components/ui/button'
import { api, ApiError } from '@/lib/api'
import { queryClient, useMe } from '@/lib/query'
import { Shell } from './shell'

const Landing = lazy(() => import('@/features/landing/landing-page'))
const Login = lazy(() => import('@/features/auth/login-page'))
const Setup = lazy(() => import('@/features/auth/setup-page'))
const Today = lazy(() => import('@/features/today/today-page'))
const Pipeline = lazy(() => import('@/features/pipeline/pipeline-page'))
const Opportunity = lazy(() => import('@/features/pipeline/opportunity-page'))
const Leads = lazy(() => import('@/features/leads/leads-page'))
const Lead = lazy(() => import('@/features/leads/lead-page'))
const Customers = lazy(() => import('@/features/customers/customers-page'))
const Customer = lazy(() => import('@/features/customers/customer-page'))
const Agenda = lazy(() => import('@/features/agenda/agenda-page'))
const Tasks = lazy(() => import('@/features/tasks/tasks-page'))
const Reports = lazy(() => import('@/features/reports/reports-page'))
const Settings = lazy(() => import('@/features/settings/settings-page'))

export function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center" role="status" aria-label="Carregando">
      <LogoMark className="size-14 animate-pulse" />
    </div>
  )
}

/** Só deixa passar quem tem sessão; primeira instalação vai para a configuração inicial. */
function RequireSession() {
  const location = useLocation()
  const me = useMe()
  const unauthorized = me.error instanceof ApiError && me.error.status === 401
  const setup = useQuery({
    queryKey: ['setup'],
    queryFn: () => api.get<{ needsSetup: boolean }>('/setup'),
    enabled: unauthorized,
  })

  useEffect(() => {
    const onUnauthorized = () => queryClient.resetQueries({ queryKey: ['me'] })
    window.addEventListener('crmlite:unauthorized', onUnauthorized)
    return () => window.removeEventListener('crmlite:unauthorized', onUnauthorized)
  }, [])

  if (unauthorized) {
    if (setup.isPending) return <Splash />
    if (setup.data?.needsSetup) return <Navigate to="/primeiro-acesso" replace />
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  if (me.data) return <Outlet />
  if (me.isError)
    return (
      <div className="mx-auto max-w-lg p-6">
        <LoadError error={me.error} retry={() => me.refetch()} />
      </div>
    )
  return <Splash />
}

function NotFound() {
  return (
    <Page title="Página não encontrada" description="O endereço pode ter mudado ou o registro foi excluído.">
      <Button asChild>
        <a href="/app">Ir para o início</a>
      </Button>
    </Page>
  )
}

function Crash() {
  const error = useRouteError()
  console.error(error)
  return (
    <Page title="Esta tela falhou" description="Recarregue a página. Se continuar, avise o administrador.">
      <Button onClick={() => window.location.reload()}>Recarregar</Button>
    </Page>
  )
}

export const router = createBrowserRouter([
  {
    errorElement: <Crash />,
    children: [
      { path: '/', element: <Landing /> },
      { path: '/login', element: <Login /> },
      { path: '/primeiro-acesso', element: <Setup /> },
      {
        path: '/app',
        element: <RequireSession />,
        children: [
          {
            element: <Shell />,
            children: [
              {
                errorElement: <Crash />,
                children: [
                  { index: true, element: <Today /> },
                  { path: 'funil', element: <Pipeline /> },
                  { path: 'oportunidades/:id', element: <Opportunity /> },
                  { path: 'leads', element: <Leads /> },
                  { path: 'leads/:id', element: <Lead /> },
                  { path: 'clientes', element: <Customers /> },
                  { path: 'clientes/:id', element: <Customer /> },
                  { path: 'agenda', element: <Agenda /> },
                  { path: 'tarefas', element: <Tasks /> },
                  { path: 'relatorios', element: <Reports /> },
                  { path: 'configuracoes', element: <Settings /> },
                  { path: '*', element: <NotFound /> },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])
