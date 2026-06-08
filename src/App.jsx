import { useEffect, useRef, useState, useCallback } from 'react'
import { AuthProvider, useAuth } from './state/auth.jsx'
import { StoreProvider, useStore } from './state/store.jsx'
import { useShortcuts } from './state/shortcuts.js'
import { requestNotificationPermission } from './state/reminders.js'
import { hasV2Data, prepareV2Import, clearV2Data } from './state/migrate.js'
import { isSupabaseConfigured } from './lib/supabase.js'
import AuthGate from './components/auth/AuthGate.jsx'
import Sidebar from './components/Sidebar.jsx'
import Topbar from './components/Topbar.jsx'
import QuickAdd from './components/QuickAdd.jsx'
import ListView from './components/ListView.jsx'
import Kanban from './components/Kanban.jsx'
import Calendar from './components/Calendar.jsx'
import Stats from './components/Stats.jsx'
import TaskEditor from './components/TaskEditor.jsx'
import Settings from './components/Settings.jsx'
import ShortcutsHelp from './components/ShortcutsHelp.jsx'
import MigrationPrompt from './components/MigrationPrompt.jsx'
import './styles.css'

function ThemeManager() {
  const { state } = useStore()
  useEffect(() => {
    const t = state.settings.theme
    const root = document.documentElement
    if (t === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      root.dataset.theme = mq.matches ? 'dark' : 'light'
      const handler = (e) => { root.dataset.theme = e.matches ? 'dark' : 'light' }
      mq.addEventListener('change', handler)
      return () => mq.removeEventListener('change', handler)
    } else {
      root.dataset.theme = t
    }
  }, [state.settings.theme])
  return null
}

function MigrationGate({ children }) {
  const { user } = useAuth()
  const { state, actions } = useStore()
  const [promptShown, setPromptShown] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (!user || !state.ui.ready) return
    if (dismissed || promptShown) return
    if (state.tasks.length > 0 || state.projects.filter((p) => !p.is_system).length > 0) {
      if (hasV2Data()) setPromptShown(true)
    }
  }, [user?.id, state.ui.ready, state.tasks.length, state.projects.length, dismissed, promptShown])

  const onMigrate = async () => {
    const data = prepareV2Import(user.id)
    if (data) {
      await actions.importData(data)
      clearV2Data()
    }
    setDismissed(true)
  }

  const onSkip = () => {
    clearV2Data()
    setDismissed(true)
  }

  if (promptShown && !dismissed) {
    return <MigrationPrompt onMigrate={onMigrate} onSkip={onSkip} />
  }
  return children
}

function AppShell() {
  const { state, actions } = useStore()
  const searchRef = useRef(null)
  const [showSettings, setShowSettings] = useState(false)
  const [showHelp, setShowHelp] = useState(false)

  useEffect(() => {
    requestNotificationPermission()
  }, [])

  const newTask = useCallback(() => {
    actions.addTask({ title: '', projectId: 'inbox' })
  }, [actions])

  const focusSearch = useCallback(() => searchRef.current?.focus(), [])

  useShortcuts({
    newTask,
    focusSearch,
    showHelp: () => setShowHelp(true),
    close: () => {
      if (state.ui.editingId) actions.setUI({ editingId: null })
      else if (showSettings) setShowSettings(false)
      else if (showHelp) setShowHelp(false)
    },
  })

  if (!state.ui.ready) {
    return (
      <div className="splash">
        <div className="splash-mark">✓</div>
        <div className="muted">Loading…</div>
      </div>
    )
  }

  const renderView = () => {
    switch (state.ui.view) {
      case 'list': return (
        <>
          <QuickAdd defaultProjectId={state.ui.selectedProjectId || 'inbox'} />
          <ListView />
        </>
      )
      case 'kanban': return <Kanban />
      case 'calendar': return <Calendar />
      case 'stats': return <Stats />
      default: return null
    }
  }

  return (
    <div className="layout">
      <Sidebar onSettings={() => setShowSettings(true)} onHelp={() => setShowHelp(true)} />
      <div className="main">
        <Topbar searchRef={searchRef} onNew={newTask} />
        <div className="content">
          {renderView()}
        </div>
        <button
          type="button"
          className="fab"
          onClick={newTask}
          aria-label="New task"
          title="New task (N)"
        >+</button>
      </div>
      <TaskEditor />
      <Settings open={showSettings} onClose={() => setShowSettings(false)} />
      <ShortcutsHelp open={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  )
}

function Root() {
  const { user, loading, isConfigured } = useAuth()

  if (!isConfigured) {
    return (
      <div className="splash">
        <div className="splash-mark">⚠</div>
        <h2>Supabase not configured</h2>
        <p className="muted">Copy <code>.env.example</code> to <code>.env.local</code> and fill in your credentials.</p>
        <p className="muted">See <code>SETUP.md</code> for the full guide.</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="splash">
        <div className="splash-mark">✓</div>
        <div className="muted">Loading…</div>
      </div>
    )
  }

  if (!user) {
    return <AuthGate />
  }

  return (
    <StoreProvider>
      <ThemeManager />
      <MigrationGate>
        <AppShell />
      </MigrationGate>
    </StoreProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  )
}
