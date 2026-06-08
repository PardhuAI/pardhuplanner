import { useMemo } from 'react'
import { useStore } from '../state/store.jsx'
import {
  isToday, isThisWeek, parseISO, format, subDays, isAfter, startOfDay,
} from 'date-fns'
import { PRIORITY_COLORS, PRIORITY_LABEL } from '../utils/color.js'

const Bar = ({ value, max, color }) => (
  <div className="bar-track">
    <div className="bar-fill" style={{ width: `${max ? (value / max) * 100 : 0}%`, background: color }} />
  </div>
)

export default function Stats() {
  const { state } = useStore()
  const tasks = state.tasks

  const completedToday = tasks.filter((t) => t.completed && t.completedAt && isToday(parseISO(t.completedAt))).length
  const completedThisWeek = tasks.filter((t) => t.completed && t.completedAt && isThisWeek(parseISO(t.completedAt), { weekStartsOn: 1 })).length
  const totalActive = tasks.filter((t) => !t.completed).length
  const totalCompleted = tasks.filter((t) => t.completed).length

  const streak = useMemo(() => {
    let s = 0
    let d = startOfDay(new Date())
    if (!tasks.some((t) => t.completed && t.completedAt && isToday(parseISO(t.completedAt)))) {
      d = subDays(d, 1)
    }
    while (true) {
      const day = format(d, 'yyyy-MM-dd')
      const has = tasks.some((t) => t.completed && t.completedAt && format(parseISO(t.completedAt), 'yyyy-MM-dd') === day)
      if (!has) break
      s++
      d = subDays(d, 1)
    }
    return s
  }, [tasks])

  const last7 = useMemo(() => {
    const out = []
    for (let i = 6; i >= 0; i--) {
      const d = subDays(new Date(), i)
      const k = format(d, 'yyyy-MM-dd')
      const count = tasks.filter((t) => t.completed && t.completedAt && format(parseISO(t.completedAt), 'yyyy-MM-dd') === k).length
      out.push({ day: format(d, 'EEE'), date: k, count })
    }
    return out
  }, [tasks])

  const byProject = useMemo(() => {
    const counts = new Map()
    tasks.filter((t) => !t.completed).forEach((t) => {
      counts.set(t.projectId, (counts.get(t.projectId) || 0) + 1)
    })
    return state.projects
      .map((p) => ({ ...p, count: counts.get(p.id) || 0 }))
      .filter((p) => p.count > 0)
      .sort((a, b) => b.count - a.count)
  }, [tasks, state.projects])

  const byPriority = useMemo(() => {
    const counts = { urgent: 0, high: 0, medium: 0, low: 0, none: 0 }
    tasks.filter((t) => !t.completed).forEach((t) => {
      counts[t.priority || 'none']++
    })
    return counts
  }, [tasks])

  const max7 = Math.max(1, ...last7.map((d) => d.count))
  const maxProj = Math.max(1, ...byProject.map((p) => p.count))
  const totalPri = Object.values(byPriority).reduce((a, b) => a + b, 0) || 1

  return (
    <div className="stats">
      <div className="stats-cards">
        <div className="stat-card">
          <div className="stat-value">{completedToday}</div>
          <div className="stat-label">Completed today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{completedThisWeek}</div>
          <div className="stat-label">This week</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{streak}🔥</div>
          <div className="stat-label">Day streak</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{totalActive}</div>
          <div className="stat-label">Active</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{totalCompleted}</div>
          <div className="stat-label">Completed total</div>
        </div>
      </div>

      <section className="stats-section">
        <h3>Last 7 days</h3>
        <div className="bars">
          {last7.map((d) => (
            <div key={d.date} className="bar-col">
              <div className="bar-value">{d.count}</div>
              <Bar value={d.count} max={max7} color="#4f46e5" />
              <div className="bar-label">{d.day}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="stats-grid">
        <section className="stats-section">
          <h3>By project</h3>
          {byProject.length === 0 ? (
            <p className="empty">No active tasks.</p>
          ) : (
            <div className="rows">
              {byProject.map((p) => (
                <div key={p.id} className="row">
                  <div className="row-label">
                    <span className="dot" style={{ background: p.color }} />
                    {p.name}
                  </div>
                  <Bar value={p.count} max={maxProj} color={p.color} />
                  <div className="row-count">{p.count}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="stats-section">
          <h3>By priority</h3>
          <div className="rows">
            {['urgent', 'high', 'medium', 'low', 'none'].map((p) => (
              <div key={p} className="row">
                <div className="row-label">{PRIORITY_LABEL[p]}</div>
                <Bar value={byPriority[p]} max={totalPri} color={PRIORITY_COLORS[p]} />
                <div className="row-count">{byPriority[p]}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
