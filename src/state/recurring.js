import { addDays, addWeeks, addMonths, parseISO, format, isValid } from 'date-fns'
import { newId } from '../utils/id.js'

export const nextOccurrence = (task) => {
  if (!task.recurring || !task.dueDate) return null
  const base = parseISO(task.dueDate)
  if (!isValid(base)) return null
  const { type, interval = 1, daysOfWeek } = task.recurring

  if (type === 'daily') return format(addDays(base, interval), 'yyyy-MM-dd')

  if (type === 'weekly') {
    if (daysOfWeek && daysOfWeek.length > 0) {
      const sorted = [...daysOfWeek].sort((a, b) => a - b)
      for (let i = 1; i <= 7; i++) {
        const candidate = addDays(base, i)
        if (sorted.includes(candidate.getDay())) return format(candidate, 'yyyy-MM-dd')
      }
    }
    return format(addWeeks(base, interval), 'yyyy-MM-dd')
  }

  if (type === 'monthly') {
    const next = addMonths(base, interval)
    const day = base.getDate()
    if (next.getDate() !== day) {
      return format(new Date(next.getFullYear(), next.getMonth() + 1, 0), 'yyyy-MM-dd')
    }
    return format(next, 'yyyy-MM-dd')
  }

  return null
}

export const spawnNextRecurring = (task) => {
  const next = nextOccurrence(task)
  if (!next) return null
  return {
    ...task,
    id: newId(),
    completed: false,
    completedAt: null,
    dueDate: next,
    createdAt: new Date().toISOString(),
    subtasks: (task.subtasks || []).map((s) => ({ ...s, id: newId(), completed: false })),
  }
}
