import {
  format,
  isToday,
  isTomorrow,
  isYesterday,
  isPast,
  isThisWeek,
  startOfDay,
  addDays,
  addWeeks,
  addMonths,
  parseISO,
  differenceInCalendarDays,
} from 'date-fns'

export const todayISO = () => format(startOfDay(new Date()), 'yyyy-MM-dd')

export const fmtDate = (iso) => {
  if (!iso) return ''
  const d = parseISO(iso)
  if (isToday(d)) return 'Today'
  if (isTomorrow(d)) return 'Tomorrow'
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'EEE, MMM d')
}

export const fmtDateLong = (iso) => {
  if (!iso) return ''
  return format(parseISO(iso), 'EEEE, MMMM d, yyyy')
}

export const fmtTime = (hhmm) => {
  if (!hhmm) return ''
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${m.toString().padStart(2, '0')} ${suffix}`
}

export const isOverdue = (iso, completed) => {
  if (!iso || completed) return false
  return isPast(parseISO(iso)) && !isToday(parseISO(iso))
}

export const daysFromToday = (iso) => differenceInCalendarDays(parseISO(iso), new Date())

export const groupBucket = (iso, completed) => {
  if (completed) return 'Completed'
  if (!iso) return 'No date'
  const d = parseISO(iso)
  if (isPast(d) && !isToday(d)) return 'Overdue'
  if (isToday(d)) return 'Today'
  if (isTomorrow(d)) return 'Tomorrow'
  if (isThisWeek(d, { weekStartsOn: 1 })) return 'This week'
  return 'Later'
}

export const BUCKET_ORDER = [
  'Overdue', 'Today', 'Tomorrow', 'This week', 'Later', 'No date', 'Completed',
]

export { parseISO, isToday, startOfDay, addDays, addWeeks, addMonths, format }
