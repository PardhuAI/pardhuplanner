import { useMemo } from 'react'
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, sortableKeyboardCoordinates, arrayMove } from '@dnd-kit/sortable'
import TaskRow from './TaskRow.jsx'
import EmptyState from './EmptyState.jsx'
import { useStore } from '../state/store.jsx'
import { isToday, parseISO, isPast, isThisWeek, addDays } from 'date-fns'
import { BUCKET_ORDER } from '../utils/date.js'
import { PRIORITY_LABEL } from '../utils/color.js'

const matchesSearch = (t, q) => {
  if (!q) return true
  const hay = [t.title, t.description, ...(t.tags || []), ...(t.subtasks || []).map((s) => s.text)]
    .filter(Boolean).join(' ').toLowerCase()
  return hay.includes(q.toLowerCase())
}

const filterForSelection = (tasks, ui, inboxId) => {
  let arr = tasks
  const { selectedList, selectedProjectId, selectedTag, search } = ui

  if (selectedProjectId) arr = arr.filter((t) => t.projectId === selectedProjectId)
  else if (selectedTag) arr = arr.filter((t) => (t.tags || []).includes(selectedTag))
  else if (selectedList === 'inbox') arr = arr.filter((t) => !t.completed && t.projectId === inboxId)
  else if (selectedList === 'today') arr = arr.filter((t) => !t.completed && t.dueDate && isToday(parseISO(t.dueDate)))
  else if (selectedList === 'upcoming') arr = arr.filter((t) => !t.completed && t.dueDate && (parseISO(t.dueDate) > addDays(new Date(), 0)))
  else if (selectedList === 'overdue') arr = arr.filter((t) => !t.completed && t.dueDate && isPast(parseISO(t.dueDate)) && !isToday(parseISO(t.dueDate)))
  else if (selectedList === 'completed') arr = arr.filter((t) => t.completed)
  else if (selectedList === 'all') arr = arr.filter((t) => !t.completed)

  if (search) arr = arr.filter((t) => matchesSearch(t, search))
  return arr
}

const groupBucket = (iso, completed) => {
  if (completed) return 'Completed'
  if (!iso) return 'No date'
  const d = parseISO(iso)
  if (isPast(d) && !isToday(d)) return 'Overdue'
  if (isToday(d)) return 'Today'
  const tomorrow = addDays(new Date(), 1)
  if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow'
  if (isThisWeek(d, { weekStartsOn: 1 })) return 'This week'
  return 'Later'
}

const groupTasks = (tasks, groupBy, sort, inboxId) => {
  if (groupBy === 'none') return [['All', tasks]]

  const groups = new Map()
  tasks.forEach((t) => {
    let key
    if (groupBy === 'bucket') key = groupBucket(t.dueDate, t.completed)
    else if (groupBy === 'project') key = t.projectId || inboxId || 'inbox'
    else if (groupBy === 'priority') key = t.priority || 'none'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(t)
  })

  const sortWithin = (a, b) => {
    if (sort === 'order') return a.order - b.order
    if (sort === 'priority') {
      const r = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 }
      const dr = r[a.priority] - r[b.priority]
      if (dr !== 0) return dr
    }
    if (sort === 'dueDate') {
      if (!a.dueDate && !b.dueDate) return 0
      if (!a.dueDate) return 1
      if (!b.dueDate) return -1
      return a.dueDate.localeCompare(b.dueDate)
    }
    if (sort === 'title') return a.title.localeCompare(b.title)
    if (sort === 'createdAt') return (b.createdAt || '').localeCompare(a.createdAt || '')
    return 0
  }
  groups.forEach((arr) => arr.sort(sortWithin))

  let entries = [...groups.entries()]
  if (groupBy === 'bucket') {
    entries.sort((a, b) => {
      const ai = BUCKET_ORDER.indexOf(a[0])
      const bi = BUCKET_ORDER.indexOf(b[0])
      return ai - bi
    })
  } else if (groupBy === 'priority') {
    const order = ['urgent', 'high', 'medium', 'low', 'none']
    entries.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
  } else if (groupBy === 'project') {
    entries.sort((a, b) => a[0].localeCompare(b[0]))
  }
  return entries
}

export default function ListView() {
  const { state, actions } = useStore()
  const inboxId = state.projects.find((p) => p.isSystem)?.id
  const tasks = useMemo(() => filterForSelection(state.tasks, state.ui, inboxId), [state.tasks, state.ui, inboxId])
  const sorted = useMemo(() => actions.sortTasks(tasks), [tasks, actions])
  const groups = useMemo(() => groupTasks(sorted, state.ui.groupBy, state.ui.sort, inboxId), [sorted, state.ui.groupBy, state.ui.sort, inboxId])
  const projectLookup = (id) => state.projects.find((p) => p.id === id)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onDragEnd = (e) => {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const ids = sorted.map((t) => t.id)
    const oldIndex = ids.indexOf(active.id)
    const newIndex = ids.indexOf(over.id)
    if (oldIndex === -1 || newIndex === -1) return
    const next = arrayMove(ids, oldIndex, newIndex)
    actions.reorderTasks(next)
  }

  const groupTitle = (key) => {
    if (state.ui.groupBy === 'project') {
      const p = projectLookup(key)
      return p ? p.name : 'No project'
    }
    if (state.ui.groupBy === 'priority') return PRIORITY_LABEL[key] || 'None'
    return key
  }

  const isFlat = state.ui.groupBy === 'none'
  const draggable = state.ui.sort === 'order'

  if (sorted.length === 0) {
    return (
      <EmptyState
        icon="✓"
        title="Nothing here"
        hint="Add a task to get started, or press N to create one."
      />
    )
  }

  return (
    <div className="list-view">
      <div className="group-bar">
        <span>Group:</span>
        {['bucket', 'project', 'priority', 'none'].map((g) => (
          <button
            key={g}
            type="button"
            className={`group-btn ${state.ui.groupBy === g ? 'active' : ''}`}
            onClick={() => actions.setUI({ groupBy: g })}
          >
            {g === 'none' ? 'Flat' : g}
          </button>
        ))}
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        {isFlat ? (
          <SortableContext items={sorted.map((t) => t.id)} strategy={verticalListSortingStrategy}>
            <div className="task-list">
              {sorted.map((t) => <TaskRow key={t.id} task={t} draggable={draggable} />)}
            </div>
          </SortableContext>
        ) : (
          groups.map(([key, items]) => (
            <section key={key} className="group">
              <header className="group-header">
                <span className="group-title">{groupTitle(key)}</span>
                <span className="group-count">{items.length}</span>
              </header>
              <SortableContext items={items.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                <div className="task-list">
                  {items.map((t) => <TaskRow key={t.id} task={t} draggable={draggable} />)}
                </div>
              </SortableContext>
            </section>
          ))
        )}
      </DndContext>
    </div>
  )
}
