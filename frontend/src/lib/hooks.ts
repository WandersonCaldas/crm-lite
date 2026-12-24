import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { api } from './api'

export function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

/** Filtros guardados na URL: sobrevivem ao botão voltar e podem ser compartilhados. */
export function useFilters<K extends string>(keys: readonly K[]) {
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(keys.map((k) => [k, params.get(k) ?? ''])) as Record<K, string>
  const page = Math.max(1, Number(params.get('pagina')) || 1)

  const setFilter = useCallback(
    (key: K, value: string) =>
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          if (value) next.set(key, value)
          else next.delete(key)
          next.delete('pagina')
          return next
        },
        { replace: true },
      ),
    [setParams],
  )
  const setPage = useCallback(
    (value: number) =>
      setParams((previous) => {
        const next = new URLSearchParams(previous)
        if (value > 1) next.set('pagina', String(value))
        else next.delete('pagina')
        return next
      }),
    [setParams],
  )
  const clear = useCallback(() => setParams({}, { replace: true }), [setParams])
  return { filters, setFilter, page, setPage, clear, active: keys.some((k) => params.get(k)) }
}

/** Formulário de criação controlado por `?novo=1`, para o menu "Criar" abrir de qualquer tela. */
export function useCreateParam() {
  const [params, setParams] = useSearchParams()
  const open = params.get('novo') === '1'
  const setOpen = useCallback(
    (value: boolean) =>
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          if (value) next.set('novo', '1')
          else next.delete('novo')
          return next
        },
        { replace: true },
      ),
    [setParams],
  )
  return [open, setOpen] as const
}

export type Theme = 'light' | 'dark' | 'system'
const themeKey = 'crmlite.theme'
const prefersDark = () => matchMedia('(prefers-color-scheme: dark)').matches

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem(themeKey) as Theme | null) ?? 'system',
  )
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () =>
      document.documentElement.classList.toggle(
        'dark',
        theme === 'dark' || (theme === 'system' && prefersDark()),
      )
    apply()
    media.addEventListener('change', apply)
    if (theme === 'system') localStorage.removeItem(themeKey)
    else localStorage.setItem(themeKey, theme)
    return () => media.removeEventListener('change', apply)
  }, [theme])
  return [theme, setTheme] as const
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title === 'CRM Lite' ? title : `${title} · CRM Lite`
  }, [title])
}

/** Registro aberto por `?item=<id>`. `known` mostra na hora o que a listagem já carregou. */
export function useItemParam<T extends { id: string }>(resource: string, known?: T[]) {
  const [params, setParams] = useSearchParams()
  const id = params.get('item')
  const query = useQuery({
    queryKey: [resource, 'item', id],
    queryFn: () => api.get<T>(`/${resource}/${id}`),
    enabled: !!id,
    // Alimenta um formulário: buscar de novo no meio da edição (ou após excluir) não serve para nada.
    staleTime: 'static',
    gcTime: 0,
  })
  const setItem = useCallback(
    (next: string | null) =>
      setParams(
        (previous) => {
          const updated = new URLSearchParams(previous)
          if (next) updated.set('item', next)
          else updated.delete('item')
          return updated
        },
        { replace: true },
      ),
    [setParams],
  )
  const item = id ? (query.data ?? known?.find((entry) => entry.id === id)) : undefined
  return { item, error: id ? query.error : null, setItem }
}

/** Em faixas com rolagem lateral, traz o filho ativo para o centro sem mexer na rolagem da página. */
export function useCenteredChild<T extends HTMLElement>(index: number) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const strip = ref.current
    const child = strip?.children[index]
    if (!strip || !(child instanceof HTMLElement)) return
    const { left, width } = child.getBoundingClientRect()
    const offset = left - strip.getBoundingClientRect().left + strip.scrollLeft
    strip.scrollTo({ left: offset - (strip.clientWidth - width) / 2, behavior: 'smooth' })
  }, [index])
  return ref
}
