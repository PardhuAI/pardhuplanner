import { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { useAuth } from '../state/auth.jsx'
import { PROJECT_COLORS, contrastOn } from '../utils/color.js'
import { isToday, parseISO, isFuture, isPast } from 'date-fns'

const SMART_LISTS = [
  { id: 'inbox', label: 'Inbox', icon: '📥' },
  { id: 'today', label: 'Today', icon: '☀' },
  { id: 'upcoming', label: 'Upcoming', icon: '⏭' },
  { id: 'overdue', label: 'Overdue', icon: '⚠' },
  { id: 'all', label: 'All tasks', icon: '🗂' },
  { id: 'completed', label: 'Completed', icon: '✓' },
]

export default function Sidebar({ onSettings, onHelp }) {
  const { state, actions } = useStore()
  const { user, signOut } = useAuth()
  const [newProjectName, setNewProjectName] = useState('')
  const [showNewProject, setShowNewProject] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const { view, selectedList, selectedProjectId, selectedTag, selectedLifeArea } = state.ui

  const inboxId = state.projects.find((p) => p.isSystem)?.id
  const counts = (id) => {
    const t = state.tasks
    switch (id) {
      case 'inbox': return t.filter((x) => !x.completed && x.projectId === inboxId).length
      case 'today': return t.filter((x) => !x.completed && x.dueDate && isToday(parseISO(x.dueDate))).length
      case 'upcoming': return t.filter((x) => !x.completed && x.dueDate && isFuture(parseISO(x.dueDate)) && !isToday(parseISO(x.dueDate))).length
      case 'overdue': return t.filter((x) => !x.completed && x.dueDate && isPast(parseISO(x.dueDate)) && !isToday(parseISO(x.dueDate))).length
      case 'all': return t.filter((x) => !x.completed).length
      case 'completed': return t.filter((x) => x.completed).length
      default: return 0
    }
  }

  const selectList = (id) => actions.setUI({ view: 'list', selectedList: id, selectedProjectId: null, selectedTag: null, selectedLifeArea: null })
  const selectProject = (id) => actions.setUI({ view: 'list', selectedList: null, selectedProjectId: id, selectedTag: null, selectedLifeArea: null })
  const selectTag = (name) => actions.setUI({ view: 'list', selectedList: null, selectedProjectId: null, selectedTag: name, selectedLifeArea: null })

  const addProject = (e) => {
    e.preventDefault()
    const name = newProjectName.trim()
    if (!name) return
    const color = PROJECT_COLORS[(state.projects.length) % PROJECT_COLORS.length]
    actions.addProject(name, color)
    setNewProjectName('')
    setShowNewProject(false)
  }

  const projectTaskCount = (id) => state.tasks.filter((t) => !t.completed && t.project_id === id).length
  const tagCount = (name) => state.tasks.filter((t) => !t.completed && (t.tags || []).includes(name)).length
  const allTags = [...new Set(state.tasks.flatMap((t) => t.tags || []))].sort()

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">✓</span>
        <span className="brand-name">Planner</span>
      </div>

      <nav className="nav-section">
        <div className="nav-section-title">Lists</div>
        {SMART_LISTS.map((l) => (
          <button
            key={l.id}
            type="button"
            className={`nav-item ${view === 'list' && selectedList === l.id ? 'active' : ''}`}
            onClick={() => selectList(l.id)}
          >
            <span className="nav-icon">{l.icon}</span>
            <span className="nav-label">{l.label}</span>
            {counts(l.id) > 0 && <span className="nav-count">{counts(l.id)}</span>}
          </button>
        ))}
      </nav>

      <nav className="nav-section">
        <div className="nav-section-title">
          <span>Projects</span>
          <button
            type="button"
            className="nav-add"
            onClick={() => setShowNewProject((s) => !s)}
            aria-label="Add project"
            title="Add project"
          >+</button>
        </div>
        {showNewProject && (
          <form className="nav-form" onSubmit={addProject}>
            <input
              autoFocus
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Project name"
              onBlur={() => !newProjectName && setShowNewProject(false)}
            />
          </form>
        )}
        {state.projects.filter((p) => !p.is_system).map((p) => (
          <button
            key={p.id}
            type="button"
            className={`nav-item ${selectedProjectId === p.id ? 'active' : ''}`}
            onClick={() => selectProject(p.id)}
          >
            <span className="nav-dot" style={{ background: p.color, color: contrastOn(p.color) }} />
            <span className="nav-label">{p.name}</span>
            {projectTaskCount(p.id) > 0 && <span className="nav-count">{projectTaskCount(p.id)}</span>}
          </button>
        ))}
      </nav>

      {allTags.length > 0 && (
        <nav className="nav-section">
          <div className="nav-section-title">Tags</div>
          {allTags.map((t) => (
            <button
              key={t}
              type="button"
              className={`nav-item ${selectedTag === t ? 'active' : ''}`}
              onClick={() => selectTag(t)}
            >
              <span className="nav-icon">#</span>
              <span className="nav-label">{t}</span>
              {tagCount(t) > 0 && <span className="nav-count">{tagCount(t)}</span>}
            </button>
          ))}
        </nav>
      )}

      <div className="sidebar-bottom">
        <button type="button" className="ghost-btn" onClick={onSettings} title="Settings">⚙</button>
        <button type="button" className="ghost-btn" onClick={onHelp} title="Keyboard shortcuts">?</button>
        <div className="user-chip" onClick={() => setShowUserMenu((s) => !s)}>
          <span className="user-avatar">{(user?.email || '?')[0].toUpperCase()}</span>
          {showUserMenu && (
            <div className="user-menu" onClick={(e) => e.stopPropagation()}>
              <div className="user-menu-email">{user?.email}</div>
              <button type="button" onClick={onSettings}>Settings</button>
              <button type="button" onClick={onHelp}>Keyboard shortcuts</button>
              <button type="button" className="danger" onClick={() => signOut()}>Sign out</button>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
