import Modal from './Modal.jsx'
import { useStore } from '../state/store.jsx'
import { useAuth } from '../state/auth.jsx'
import { tasksToCSV } from '../utils/csv.js'

export default function Settings({ open, onClose }) {
  const { state, actions } = useStore()
  const { user, signOut } = useAuth()

  const allTags = [...new Set(state.tasks.flatMap((t) => t.tags || []))].sort()

  const onExport = async () => {
    const data = await actions.exportCloud()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `planner-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const onExportCSV = () => {
    const csv = tasksToCSV(state.tasks, state.projects)
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `planner-tasks-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const onImport = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        const data = {
          tasks: Array.isArray(parsed) ? parsed : (parsed.tasks || []),
          projects: parsed.projects || [],
        }
        if (!Array.isArray(data.tasks)) throw new Error('Invalid file: missing tasks array.')
        if (confirm(`Import ${data.tasks.length} tasks? This will be added to your current data.`)) {
          actions.importData(data)
          onClose()
        }
      } catch (err) {
        alert('Import failed: ' + err.message)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const onClearCompleted = () => {
    if (confirm('Remove all completed tasks?')) actions.clearCompleted()
  }

  return (
    <Modal open={open} onClose={onClose} title="Settings" size="md">
      <div className="settings-grid">
        <div className="settings-section">
          <h4>Account</h4>
          <p className="muted">Signed in as <strong>{user?.email}</strong></p>
          <button type="button" className="btn" onClick={() => signOut()}>Sign out</button>
        </div>

        <div className="settings-section">
          <h4>Appearance</h4>
          <div className="theme-row">
            {['light', 'dark', 'system'].map((t) => (
              <button
                key={t}
                type="button"
                className={`theme-pill ${state.settings.theme === t ? 'active' : ''}`}
                onClick={() => actions.setSettings({ theme: t })}
              >{t}</button>
            ))}
          </div>
        </div>

        <div className="settings-section">
          <h4>Data</h4>
          <div className="settings-actions">
            <button type="button" className="btn" onClick={onExport}>Export JSON</button>
            <button type="button" className="btn" onClick={onExportCSV}>Export CSV</button>
            <label className="btn">
              Import JSON
              <input type="file" accept="application/json" onChange={onImport} hidden />
            </label>
          </div>
        </div>

        <div className="settings-section">
          <h4>Maintenance</h4>
          <button type="button" className="btn" onClick={onClearCompleted}>Clear completed tasks</button>
        </div>

        <div className="settings-section">
          <h4>Stats</h4>
          <p className="muted">
            {state.tasks.length} tasks · {state.projects.length} projects · {allTags.length} tags
          </p>
        </div>
      </div>
    </Modal>
  )
}
