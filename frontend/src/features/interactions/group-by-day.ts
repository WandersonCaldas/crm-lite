import { format, parseISO } from 'date-fns'

/** Junta itens vizinhos do mesmo dia (fuso local), preservando a ordem recebida. */
export function groupByDay<T extends { occurredAt: string }>(items: T[]) {
  const groups: { day: string; items: T[] }[] = []
  for (const item of items) {
    const day = format(parseISO(item.occurredAt), 'yyyy-MM-dd')
    const last = groups.at(-1)
    if (last?.day === day) last.items.push(item)
    else groups.push({ day, items: [item] })
  }
  return groups
}
