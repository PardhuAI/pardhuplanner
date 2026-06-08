import { useState, useMemo } from 'react'
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval,
  format, isToday, isSameMonth, isSameDay, addMonths, subMonths, parseISO,
} from 'date-fns'
import { useStore } from '../state/store.jsx'
import TaskRow from './TaskRow.jsx'

const DOW_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function Calendar() {
  const { state, actions } = useStore()
  const [cursor, setCursor] = useState(new Date())
  const [selectedDay, setSelectedDay] = useState(new Date())

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 0 })
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 0 })
    return eachDayOfInterval({ start, end })
  }, [cursor])

  const tasksByDay = useMemo(() => {
    const map = new Map()
    state.tasks.forEach((t) => {
      if (!t.dueDate) return
      const k = t.dueDate
      if (!map.has(k)) map.set(k, [])
      map.get(k).push(t)
    })
    return map
  }, [state.tasks])

  const selectedISO = format(selectedDay, 'yyyy-MM-dd')
  const selectedTasks = (tasksByDay.get(selectedISO) || []).sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1
    return (a.dueTime || '').localeCompare(b.dueTime || '')
  })

  return (
    <div className="calendar">
      <header className="calendar-header">
        <div className="calendar-nav">
          <button type="button" className="icon-btn" onClick={() => setCursor(subMonths(cursor, 1))} aria-label="Previous month">‹</button>
          <h2>{format(cursor, 'MMMM yyyy')}</h2>
          <button type="button" className="icon-btn" onClick={() => setCursor(addMonths(cursor, 1))} aria-label="Next month">›</button>
        </div>
        <button type="button" className="btn btn-ghost" onClick={() => { const t = new Date(); setCursor(t); setSelectedDay(t) }}>Today</button>
      </header>

      <div className="calendar-grid">
        {DOW_LABELS.map((d) => <div key={d} className="calendar-dow">{d}</div>)}
        {days.map((d) => {
          const iso = format(d, 'yyyy-MM-dd')
          const tasks = tasksByDay.get(iso) || []
          const inMonth = isSameMonth(d, cursor)
          const selected = isSameDay(d, selectedDay)
          return (
            <button
              key={iso}
              type="button"
              className={`calendar-day ${inMonth ? '' : 'dim'} ${isToday(d) ? 'today' : ''} ${selected ? 'selected' : ''}`}
              onClick={() => setSelectedDay(d)}
            >
              <span className="calendar-day-num">{format(d, 'd')}</span>
              {tasks.length > 0 && (
                <div className="calendar-dots">
                  {tasks.slice(0, 4).map((t) => (
                    <span
                      key={t.id}
                      className={`dot ${t.completed ? 'done' : t.priority || ''}`}
                    />
                  ))}
                  {tasks.length > 4 && <span className="dot more">+{tasks.length - 4}</span>}
                </div>
              )}
            </button>
          )
        })}
      </div>

      <section className="calendar-side">
        <header className="calendar-side-header">
          <h3>{format(selectedDay, 'EEEE, MMMM d')}</h3>
          <span className="count">{selectedTasks.length} {selectedTasks.length === 1 ? 'task' : 'tasks'}</span>
        </header>
        {selectedTasks.length === 0 ? (
          <p className="empty">No tasks scheduled. Add one below.</p>
        ) : (
          <div className="task-list">
            {selectedTasks.map((t) => <TaskRow key={t.id} task={t} />)}
          </div>
        )}
        <form
          className="quick-add"
          onSubmit={(e) => {
            e.preventDefault()
            const fd = new FormData(e.currentTarget)
            const title = (fd.get('title') || '').toString().trim()
            if (!title) return
            actions.addTask({ title, dueDate: selectedISO })
            e.currentTarget.reset()
          }}
        >
          <span className="quick-add-icon">+</span>
          <input name="title" type="text" placeholder={`Add task for ${format(selectedDay, 'MMM d')}…`} />
        </form>
      </section>
    </div>
  )
}
