import { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { format, addDays, nextDay } from 'date-fns'

const WEEKDAYS = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }

const parseInput = (raw, projects) => {
  let title = raw
  const patch = { tags: [] }
  const tagRe = /(^|\s)#([a-zA-Z0-9_-]+)/g
  let m
  const tags = []
  while ((m = tagRe.exec(title))) tags.push(m[2])
  if (tags.length) {
    title = title.replace(tagRe, '').replace(/\s+/g, ' ').trim()
    patch.tags = tags
  }

  const prioRe = /(^|\s)!(p[1-4]|urgent|high|med|medium|low|none)\b/i
  const pm = title.match(prioRe)
  if (pm) {
    const v = pm[2].toLowerCase()
    if (v === 'urgent' || v === 'p1') patch.priority = 'urgent'
    else if (v === 'high' || v === 'p2') patch.priority = 'high'
    else if (v === 'med' || v === 'medium' || v === 'p3') patch.priority = 'medium'
    else if (v === 'low' || v === 'p4') patch.priority = 'low'
    else if (v === 'none') patch.priority = 'none'
    title = title.replace(prioRe, '').trim()
  }

  const atRe = /(^|\s)@(today|tomorrow|mon|tue|wed|thu|fri|sat|sun)\b/i
  const am = title.match(atRe)
  if (am) {
    const v = am[2].toLowerCase()
    const now = new Date()
    if (v === 'today') patch.dueDate = format(now, 'yyyy-MM-dd')
    else if (v === 'tomorrow') patch.dueDate = format(addDays(now, 1), 'yyyy-MM-dd')
    else {
      const target = WEEKDAYS[v]
      patch.dueDate = format(nextDay(now, target), 'yyyy-MM-dd')
    }
    title = title.replace(atRe, '').trim()
  }

  const plusRe = /\+([A-Za-z0-9 _-]+)/
  const plm = title.match(plusRe)
  if (plm) {
    const name = plm[1].trim().toLowerCase()
    const found = projects.find((p) => p.name.toLowerCase() === name)
    if (found) {
      patch.projectId = found.id
      title = title.replace(plusRe, '').trim()
    }
  }

  return { title: title.trim(), patch }
}

export default function QuickAdd({ defaultProjectId = 'inbox' }) {
  const { state, actions } = useStore()
  const [text, setText] = useState('')
  const [expanded, setExpanded] = useState(false)

  const submit = (e) => {
    e?.preventDefault?.()
    const raw = text.trim()
    if (!raw) return
    const { title, patch } = parseInput(raw, state.projects)
    if (!title) { setText(''); return }
    actions.addTask({
      title,
      projectId: patch.projectId || defaultProjectId,
      tags: patch.tags || [],
      priority: patch.priority || 'none',
      dueDate: patch.dueDate || null,
    })
    state.tags.forEach((t) => { if (patch.tags?.includes(t)) return })
    patch.tags?.forEach((t) => { if (!state.tags.includes(t)) actions.addTag(t) })
    setText('')
  }

  return (
    <form className="quick-add" onSubmit={submit}>
      <span className="quick-add-icon">+</span>
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={() => setExpanded(true)}
        onBlur={() => !text && setExpanded(false)}
        placeholder="Add a task — try #tag !high @tomorrow +Project"
      />
      {text && (
        <div className="quick-add-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setText('')}>Clear</button>
          <button type="submit" className="btn btn-primary">Add</button>
        </div>
      )}
    </form>
  )
}
