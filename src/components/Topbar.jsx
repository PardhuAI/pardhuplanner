import { useStore } from '../state/store.jsx'
import { useRef } from 'react'

const VIEWS = [
  { id: 'list', label: 'List' },
  { id: 'kanban', label: 'Board' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'stats', label: 'Stats' },
]

const SORTS = [
  { id: 'order', label: 'Manual' },
  { id: 'priority', label: 'Priority' },
  { id: 'dueDate', label: 'Due date' },
  { id: 'title', label: 'Title' },
  { id: 'createdAt', label: 'Created' },
]

const titleForSelection = (state) => {
  const { selectedList, selectedProjectId, selectedTag } = state.ui
  if (selectedProjectId) {
    const p = state.projects.find((x) => x.id === selectedProjectId)
    return p?.name || 'Project'
  }
  if (selectedTag) return `#${selectedTag}`
  switch (selectedList) {
    case 'inbox': return 'Inbox'
    case 'today': return 'Today'
    case 'upcoming': return 'Upcoming'
    case 'overdue': return 'Overdue'
    case 'all': return 'All tasks'
    case 'completed': return 'Completed'
    default: return 'Tasks'
  }
}

export default function Topbar({ onNew, searchRef }) {
  const { state, actions } = useStore()
  const inputRef = useRef(null)
  const ref = searchRef || inputRef

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h1 className="topbar-title">{titleForSelection(state)}</h1>
        <div className="view-switch">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`view-btn ${state.ui.view === v.id ? 'active' : ''}`}
              onClick={() => actions.setUI({ view: v.id })}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      <div className="topbar-right">
        <div className="search">
          <span className="search-icon">⌕</span>
          <input
            ref={ref}
            type="text"
            value={state.ui.search}
            onChange={(e) => actions.setUI({ search: e.target.value })}
            placeholder="Search…  (press /)"
          />
          {state.ui.search && (
            <button type="button" className="search-clear" onClick={() => actions.setUI({ search: '' })}>×</button>
          )}
        </div>

        <select
          className="sort-select"
          value={state.ui.sort}
          onChange={(e) => actions.setUI({ sort: e.target.value })}
          title="Sort"
        >
          {SORTS.map((s) => <option key={s.id} value={s.id}>Sort: {s.label}</option>)}
        </select>

        <button type="button" className="btn btn-primary" onClick={onNew}>
          + New
        </button>
      </div>
    </header>
  )
}
