import {
  addDays,
  differenceInMinutes,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import type { Appointment } from '@/lib/types'

const dayMinutes = 24 * 60
/** Altura mínima de um evento na grade, em minutos, para o título caber. */
export const minEventMinutes = 30
const monday = { weekStartsOn: 1 } as const

export type Placed = {
  appointment: Appointment
  /** Minutos desde a meia-noite, limitados ao dia. */
  start: number
  end: number
  column: number
  columns: number
}

/** O date-fns abrevia sábado sem acento. */
export const weekdayShort = (day: Date) => ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][day.getDay()]

export const weekDays = (day: Date) =>
  eachDayOfInterval({ start: startOfWeek(day, monday), end: endOfWeek(day, monday) })

/** Semanas completas que cobrem o mês. */
export const monthDays = (day: Date) =>
  eachDayOfInterval({
    start: startOfWeek(startOfMonth(day), monday),
    end: endOfWeek(endOfMonth(day), monday),
  })

/** Compromissos que tocam o dia, em ordem; quem termina à meia-noite não invade o dia seguinte. */
export function onDay(appointments: Appointment[], day: Date) {
  const start = startOfDay(day).getTime()
  const end = addDays(startOfDay(day), 1).getTime()
  return appointments
    .filter(({ startsAt, endsAt }) => Date.parse(startsAt) < end && Date.parse(endsAt) > start)
    .sort(
      (a, b) =>
        Date.parse(a.startsAt) - Date.parse(b.startsAt) || Date.parse(b.endsAt) - Date.parse(a.endsAt),
    )
}

/**
 * Posiciona os compromissos do dia: quem se sobrepõe divide a largura em colunas,
 * e cada grupo de sobreposição usa só as colunas de que precisa.
 */
export function layoutDay(appointments: Appointment[], day: Date): Placed[] {
  const midnight = startOfDay(day)
  const placed: Placed[] = []
  let group: Placed[] = []
  let columnEnds: number[] = []

  const closeGroup = () => {
    for (const item of group) item.columns = columnEnds.length
    placed.push(...group)
    group = []
    columnEnds = []
  }

  for (const appointment of onDay(appointments, day)) {
    const start = Math.min(
      Math.max(0, differenceInMinutes(new Date(appointment.startsAt), midnight)),
      dayMinutes - minEventMinutes,
    )
    const end = Math.min(
      dayMinutes,
      Math.max(start + minEventMinutes, differenceInMinutes(new Date(appointment.endsAt), midnight)),
    )
    if (columnEnds.every((columnEnd) => columnEnd <= start)) closeGroup()
    const free = columnEnds.findIndex((columnEnd) => columnEnd <= start)
    const column = free < 0 ? columnEnds.length : free
    columnEnds[column] = end
    group.push({ appointment, start, end, column, columns: 1 })
  }
  closeGroup()
  return placed
}
