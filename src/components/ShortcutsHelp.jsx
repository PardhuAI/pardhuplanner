import Modal from './Modal.jsx'

const SHORTCUTS = [
  { key: 'N', desc: 'New task' },
  { key: '/', desc: 'Focus search' },
  { key: '1', desc: 'Inbox' },
  { key: '2', desc: 'Today' },
  { key: '3', desc: 'Upcoming' },
  { key: '4', desc: 'Board view' },
  { key: '5', desc: 'Calendar view' },
  { key: '6', desc: 'Stats' },
  { key: 'I', desc: 'Inbox' },
  { key: 'T', desc: 'Today' },
  { key: 'U', desc: 'Upcoming' },
  { key: 'A', desc: 'All tasks' },
  { key: 'Esc', desc: 'Close modal / blur input' },
  { key: '?', desc: 'Show this help' },
]

export default function ShortcutsHelp({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts" size="sm">
      <div className="shortcuts-list">
        {SHORTCUTS.map((s) => (
          <div key={s.key + s.desc} className="shortcut-row">
            <kbd>{s.key}</kbd>
            <span>{s.desc}</span>
          </div>
        ))}
      </div>
    </Modal>
  )
}
