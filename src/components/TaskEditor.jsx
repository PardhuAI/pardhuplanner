import { useState, useEffect } from 'react'
import Modal from './Modal.jsx'
import { useStore } from '../state/store.jsx'
import { PRIORITY_COLORS, PRIORITY_LABEL } from '../utils/color.js'
import { newId } from '../utils/id.js'

const RECUR_TYPES = [
  { id: '', label: 'None' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
]

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export default function TaskEditor() {
  const { state, actions } = useStore()
  const id = state.ui.editingId
  const task = state.tasks.find((t) => t.id === id)
  const [draft, setDraft] = useState(null)
  const [tagInput, setTagInput] = useState('')
  const [subInput, setSubInput] = useState('')

  useEffect(() => {
    if (task) setDraft({ ...task })
    else setDraft(null)
  }, [id, task?.id])

  if (!task || !draft) return null

  const close = () => actions.setUI({ editingId: null })

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }))

  const save = (overrides = {}) => {
    const final = { ...draft, ...overrides }
    const cleaned = {
      ...final,
      title: final.title.trim() || '(untitled)',
      tags: (final.tags || []).filter(Boolean),
      subtasks: (final.subtasks || []).filter((s) => s.text.trim()),
    }
    actions.updateTask(task.id, cleaned)
    if (overrides.close) close()
  }

  const addTag = () => {
    const t = tagInput.trim().replace(/^#/, '')
    if (!t) return
    if (draft.tags?.includes(t)) { setTagInput(''); return }
    set({ tags: [...(draft.tags || []), t] })
    if (!state.tags.includes(t)) actions.addTag(t)
    setTagInput('')
  }

  const removeTag = (t) => set({ tags: (draft.tags || []).filter((x) => x !== t) })

  const addSub = () => {
    const text = subInput.trim()
    if (!text) return
    set({ subtasks: [...(draft.subtasks || []), { id: newId(), text, completed: false }] })
    setSubInput('')
  }

  const updateSub = (subId, patch) => {
    set({ subtasks: (draft.subtasks || []).map((s) => s.id === subId ? { ...s, ...patch } : s) })
  }

  const removeSub = (subId) => {
    set({ subtasks: (draft.subtasks || []).filter((s) => s.id !== subId) })
  }

  const setRecurringType = (type) => {
    if (!type) set({ recurring: null })
    else set({ recurring: { type, interval: 1, daysOfWeek: [] } })
  }

  const toggleDay = (day) => {
    const r = draft.recurring || { type: 'weekly', interval: 1, daysOfWeek: [] }
    const days = r.daysOfWeek || []
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day]
    set({ recurring: { ...r, daysOfWeek: next.sort() } })
  }

  return (
    <Modal
      open
      onClose={() => { save({ close: true }) }}
      title="Edit task"
      size="lg"
      footer={
        <>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              if (confirm('Delete this task?')) { actions.deleteTask(task.id); close() }
            }}
          >Delete</button>
          <div style={{ flex: 1 }} />
          <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={() => { save({ close: true }) }}>Save</button>
        </>
      }
    >
      <div className="editor-grid">
        <div className="field full">
          <input
            className="editor-title"
            value={draft.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Task title"
            autoFocus
          />
        </div>

        <div className="field full">
          <label>Description</label>
          <textarea
            value={draft.description || ''}
            onChange={(e) => set({ description: e.target.value })}
            placeholder="Add notes…"
            rows={3}
          />
        </div>

        <div className="field">
          <label>Project</label>
          <select
            value={draft.projectId || 'inbox'}
            onChange={(e) => set({ projectId: e.target.value })}
          >
            {state.projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Priority</label>
          <div className="priority-row">
            {['none', 'low', 'medium', 'high', 'urgent'].map((p) => (
              <button
                key={p}
                type="button"
                className={`priority-pill ${draft.priority === p ? 'active' : ''}`}
                style={draft.priority === p ? { background: PRIORITY_COLORS[p], color: p === 'none' ? '#111' : '#fff', borderColor: PRIORITY_COLORS[p] } : {}}
                onClick={() => set({ priority: p })}
              >
                {PRIORITY_LABEL[p]}
              </button>
            ))}
          </div>
        </div>

        <div className="field full">
          <label>Tags</label>
          <div className="tag-input-row">
            {(draft.tags || []).map((t) => (
              <span key={t} className="tag-chip">
                #{t}
                <button type="button" onClick={() => removeTag(t)} aria-label={`Remove ${t}`}>×</button>
              </span>
            ))}
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag() } }}
              onBlur={addTag}
              placeholder="Add tag (press Enter)"
            />
          </div>
        </div>

        <div className="field">
          <label>Due date</label>
          <input
            type="date"
            value={draft.dueDate || ''}
            onChange={(e) => set({ dueDate: e.target.value || null })}
          />
        </div>

        <div className="field">
          <label>Time</label>
          <input
            type="time"
            value={draft.dueTime || ''}
            onChange={(e) => set({ dueTime: e.target.value || null })}
            disabled={!draft.dueDate}
          />
        </div>

        <div className="field">
          <label>Recurring</label>
          <select
            value={draft.recurring?.type || ''}
            onChange={(e) => setRecurringType(e.target.value)}
          >
            {RECUR_TYPES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </div>

        <div className="field">
          <label>Remind me</label>
          <select
            value={draft.reminderMinutesBefore ?? 0}
            onChange={(e) => set({ reminderMinutesBefore: Number(e.target.value) })}
            disabled={!draft.dueDate}
          >
            <option value={0}>No reminder</option>
            <option value={5}>5 min before</option>
            <option value={10}>10 min before</option>
            <option value={15}>15 min before</option>
            <option value={30}>30 min before</option>
            <option value={60}>1 hour before</option>
            <option value={1440}>1 day before</option>
          </select>
        </div>

        {draft.recurring?.type === 'weekly' && (
          <div className="field full">
            <label>Repeat on</label>
            <div className="day-row">
              {DAY_LABELS.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  className={`day-pill ${(draft.recurring.daysOfWeek || []).includes(i) ? 'active' : ''}`}
                  onClick={() => toggleDay(i)}
                >{d}</button>
              ))}
            </div>
          </div>
        )}

        <div className="field full">
          <label>Subtasks</label>
          <div className="subtask-list">
            {(draft.subtasks || []).map((s) => (
              <div key={s.id} className="subtask-row">
                <label className="checkbox small">
                  <input
                    type="checkbox"
                    checked={s.completed}
                    onChange={(e) => updateSub(s.id, { completed: e.target.checked })}
                  />
                  <span className="checkmark" />
                </label>
                <input
                  className={s.completed ? 'completed' : ''}
                  value={s.text}
                  onChange={(e) => updateSub(s.id, { text: e.target.value })}
                />
                <button type="button" className="icon-btn danger" onClick={() => removeSub(s.id)} aria-label="Remove subtask">×</button>
              </div>
            ))}
            <div className="subtask-row">
              <span className="checkbox small"><span className="checkmark" /></span>
              <input
                value={subInput}
                onChange={(e) => setSubInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSub() } }}
                placeholder="Add subtask and press Enter"
              />
              <button type="button" className="icon-btn" onClick={addSub}>+</button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}
