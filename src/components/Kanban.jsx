import { DndContext, PointerSensor, useSensor, useSensors, closestCorners, useDroppable } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useStore } from '../state/store.jsx'
import { fmtDate, isOverdue } from '../utils/date.js'
import { PRIORITY_COLORS } from '../utils/color.js'

const COLUMNS = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'today', label: 'Today' },
  { id: 'progress', label: 'In progress' },
  { id: 'done', label: 'Done' },
]

function KanbanCard({ task }) {
  const { state, actions } = useStore()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id })
  const project = state.projects.find((p) => p.id === task.projectId)
  const overdue = isOverdue(task.dueDate, task.completed)
  const subTotal = (task.subtasks || []).length
  const subDone = (task.subtasks || []).filter((s) => s.completed).length

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`kanban-card ${task.completed ? 'completed' : ''}`}
      {...attributes}
      {...listeners}
      onDoubleClick={() => actions.setUI({ editingId: task.id })}
    >
      {task.priority !== 'none' && (
        <span className="kanban-priority" style={{ background: PRIORITY_COLORS[task.priority] }} title={task.priority} />
      )}
      <div className="kanban-title">{task.title || '(untitled)'}</div>
      <div className="kanban-meta">
        {task.dueDate && (
          <span className={`chip ${overdue ? 'chip-danger' : ''}`}>📅 {fmtDate(task.dueDate)}</span>
        )}
        {project && project.id !== 'inbox' && (
          <span className="chip" style={{ color: project.color }}>
            <span className="chip-dot" style={{ background: project.color }} />
            {project.name}
          </span>
        )}
        {subTotal > 0 && <span className="chip">{subDone}/{subTotal}</span>}
      </div>
    </div>
  )
}

function Column({ column, tasks }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })
  return (
    <div ref={setNodeRef} className={`kanban-col ${isOver ? 'over' : ''}`}>
      <header className="kanban-col-header">
        <span>{column.label}</span>
        <span className="kanban-col-count">{tasks.length}</span>
      </header>
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="kanban-col-list">
          {tasks.map((t) => <KanbanCard key={t.id} task={t} />)}
          {tasks.length === 0 && <div className="kanban-empty">Drop tasks here</div>}
        </div>
      </SortableContext>
    </div>
  )
}

export default function Kanban() {
  const { state, actions } = useStore()
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const byCol = COLUMNS.reduce((acc, c) => { acc[c.id] = []; return acc }, {})
  state.tasks.forEach((t) => {
    const colId = t.completed ? 'done' : (t.status || 'backlog')
    if (byCol[colId]) byCol[colId].push(t)
    else byCol.backlog.push(t)
  })

  const onDragEnd = (e) => {
    const { active, over } = e
    if (!over) return
    const task = state.tasks.find((t) => t.id === active.id)
    if (!task) return

    let targetCol = null
    for (const c of COLUMNS) {
      if (c.id === over.id) { targetCol = c.id; break }
    }
    if (!targetCol) {
      const overTask = state.tasks.find((t) => t.id === over.id)
      if (overTask) {
        targetCol = overTask.completed ? 'done' : (overTask.status || 'backlog')
      }
    }
    if (!targetCol) return

    if (targetCol === 'done') {
      if (!task.completed) actions.updateTask(task.id, { status: 'done', completed: true, completedAt: new Date().toISOString() })
    } else {
      const patch = { status: targetCol }
      if (task.completed) { patch.completed = false; patch.completedAt = null }
      if (patch.status !== task.status || task.completed) actions.updateTask(task.id, patch)
    }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
      <div className="kanban">
        {COLUMNS.map((c) => <Column key={c.id} column={c} tasks={byCol[c.id]} />)}
      </div>
    </DndContext>
  )
}
