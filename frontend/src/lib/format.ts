import { differenceInCalendarDays, format, formatDistanceToNow, formatDistanceToNowStrict, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const brlShort = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
})
const pct = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 0 })

export const money = (value: number) => brl.format(value)
export const moneyShort = (value: number) => brlShort.format(value)
export const percent = (value: number | null) => (value === null ? 'sem dados' : pct.format(value))

/** `parseISO` trata `yyyy-MM-dd` como data local, sem deslocar o dia pelo fuso. */
export const date = (iso: string) => format(parseISO(iso), 'dd/MM/yyyy')
export const dateShort = (iso: string) => format(parseISO(iso), "d 'de' MMM", { locale: ptBR })
export const time = (iso: string) => format(parseISO(iso), 'HH:mm')
export const dateTime = (iso: string) => format(parseISO(iso), "dd/MM/yyyy 'às' HH:mm")
export const ago = (iso: string) => formatDistanceToNow(parseISO(iso), { locale: ptBR, addSuffix: true })
/** Tempo decorrido sem "cerca de", para colunas e linhas densas: "há 2 meses". */
export const since = (iso: string) =>
  formatDistanceToNowStrict(parseISO(iso), { locale: ptBR, addSuffix: true })
export const monthShort = (month: string) => format(parseISO(`${month}-01`), 'MMM', { locale: ptBR })
export const monthLong = (month: string) =>
  format(parseISO(`${month}-01`), "MMMM 'de' yyyy", { locale: ptBR })

/** Data relativa para prazos: "hoje", "amanhã", "atrasada 3 dias", "12 de jan". */
export function due(iso: string, today = new Date()) {
  const days = differenceInCalendarDays(parseISO(iso), today)
  if (days === 0) return 'hoje'
  if (days === 1) return 'amanhã'
  if (days === -1) return 'ontem'
  if (days < 0) return `há ${-days} dias`
  if (days < 7) return format(parseISO(iso), 'EEEE', { locale: ptBR })
  return dateShort(iso)
}
export const isPast = (iso: string, today = new Date()) =>
  differenceInCalendarDays(parseISO(iso), today) < 0

/** Valor para `<input type="date">` e `<input type="datetime-local">`, no fuso local. */
export const toDateInput = (value: Date) => format(value, 'yyyy-MM-dd')
export const toDateTimeInput = (value: Date) => format(value, "yyyy-MM-dd'T'HH:mm")
export const fromDateTimeInput = (value: string) => new Date(value).toISOString()

export function phone(value: string | null) {
  let d = (value ?? '').replace(/\D/g, '')
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2)
  if (d.length > 11) return `+${d}`
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  const split = d.length === 11 ? 7 : 6
  return `(${d.slice(0, 2)}) ${d.slice(2, split)}-${d.slice(split)}`
}

export function whatsappUrl(value: string) {
  const d = value.replace(/\D/g, '')
  return `https://wa.me/${d.length <= 11 ? `55${d}` : d}`
}

/** CPF ou CNPJ, inclusive o CNPJ alfanumérico. */
export function document(value: string | null, type?: 'Company' | 'Person') {
  const v = (value ?? '').replace(/[^0-9a-z]/gi, '').toUpperCase()
  const person = type ? type === 'Person' : v.length <= 11
  const [mask, max] = person ? ['###.###.###-##', 11] : ['##.###.###/####-##', 14]
  let out = ''
  let i = 0
  for (const char of mask) {
    if (i >= Math.min(v.length, max)) break
    out += char === '#' ? v[i++] : char
  }
  return out
}

export const initials = (name: string) => {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export const plural = (n: number, one: string, many: string) =>
  `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`
