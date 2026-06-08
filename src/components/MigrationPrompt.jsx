import Modal from './Modal.jsx'

export default function MigrationPrompt({ onMigrate, onSkip }) {
  return (
    <Modal open onClose={onSkip} title="Bring your old data?" size="sm">
      <p>
        We found tasks and projects from your previous version in this browser.
        Would you like to import them into your new cloud account?
      </p>
      <p className="muted">
        Your local data will be cleared after import, so you don't see this again.
      </p>
      <div className="migration-actions">
        <button type="button" className="btn btn-ghost" onClick={onSkip}>Skip</button>
        <button type="button" className="btn btn-primary" onClick={onMigrate}>
          Import my data
        </button>
      </div>
    </Modal>
  )
}
