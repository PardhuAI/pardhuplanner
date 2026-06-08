import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useStore } from '../state/store.jsx'
import { fmtDate, fmtTime, isOverdue } from '../utils/date.js'
import { PRIORITY_COLORS } from '../utils/color.js'

export default function TaskRow({ task, draggable = true }) {
  const { state, actions } = useStore()
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging,
  } = useSortable({ id: task.id, disabled: !draggable })

  const project = state.projects.find((p) => p.id === task.projectId)
  const subTotal = (task.subtasks || []).length
  const subDone = (task.subtasks || []).filter((s) => s.completed).length
  const overdue = isOverdue(task.dueDate, task.completed)

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`task-row ${task.completed ? 'completed' : ''} ${isDragging ? 'dragging' : ''}`}
    >
      {draggable && (
        <button
          type="button"
          className="drag-handle"
          aria-label="Drag to reorder"
          {...attributes}
          {...listeners}
        >⋮⋮</button>
      )}

      <label className="checkbox" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={task.completed}
          onChange={() => actions.toggleTask(task.id)}
        />
        <span className="checkmark" />
      </label>

      <button
        type="button"
        className="task-main"
        onClick={() => actions.setUI({ editingId: task.id })}
      >
        <div className="task-title-line">
          <span className="task-title">{task.title || '(untitled)'}</span>
        </div>
        <div className="task-meta">
          {task.priority !== 'none' && (
            <span className="chip" style={{ color: PRIORITY_COLORS[task.priority] }}>
              <span className="chip-dot" style={{ background: PRIORITY_COLORS[task.priority] }} />
              {task.priority}
            </span>
          )}
          {task.dueDate && (
            <span className={`chip ${overdue ? 'chip-danger' : ''}`}>
              📅 {fmtDate(task.dueDate)}{task.dueTime ? ` · ${fmtTime(task.dueTime)}` : ''}
            </span>
          )}
          {task.recurring && (
            <span className="chip">↻ {task.recurring.type}</span>
          )}
          {project && project.id !== 'inbox' && (
            <span className="chip" style={{ color: project.color }}>
              <span className="chip-dot" style={{ background: project.color }} />
              {project.name}
            </span>
          )}
          {(task.tags || []).map((t) => (
            <span key={t} className="chip chip-tag">#{t}</span>
          ))}
          {subTotal > 0 && (
            <span className="chip">{subDone}/{subTotal}</span>
          )}
        </div>
        {subTotal > 0 && (
          <div className="subtask-bar">
            <div className="subtask-bar-fill" style={{ width: `${(subDone / subTotal) * 100}%` }} />
          </div>
        )}
      </button>

      <div className="task-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={() => actions.setUI({ editingId: task.id })}
          aria-label="Edit"
          title="Edit"
        >✎</button>
        <button
          type="button"
          className="icon-btn danger"
          onClick={() => {
            if (confirm(`Delete "${task.title}"?`)) actions.deleteTask(task.id)
          }}
          aria-label="Delete"
          title="Delete"
        >🗑</button>
      </div>
    </div>
  )
}
