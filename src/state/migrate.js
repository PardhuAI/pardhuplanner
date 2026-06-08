import { newId } from '../utils/id.js'

const V2_KEY = 'todo-app:state:v1'

const transformTask = (t, userId, projectIdMap) => ({
  id: newId(),
  user_id: userId,
  title: t.title || '',
  description: t.description || '',
  completed: !!t.completed,
  createdAt: t.createdAt || new Date().toISOString(),
  completedAt: t.completedAt || null,
  projectId: projectIdMap[t.projectId] || 'inbox',
  priority: t.priority || 'none',
  dueDate: t.dueDate || null,
  dueTime: t.dueTime || null,
  recurring: t.recurring || null,
  reminderMinutesBefore: t.reminderMinutesBefore || 0,
  status: t.status || 'backlog',
  order: typeof t.order === 'number' ? t.order : Date.now(),
  tags: t.tags || [],
  subtasks: t.subtasks || [],
  lifeArea: t.lifeArea || null,
  goalId: t.goalId || null,
})

const transformProject = (p) => ({
  id: newId(),
  name: p.name,
  color: p.color || '#4f46e5',
  order: p.order || 0,
  isSystem: !!p.isSystem,
  lifeArea: null,
  archived: false,
})

export const hasV2Data = () => {
  try {
    const raw = localStorage.getItem(V2_KEY)
    if (!raw) return false
    const data = JSON.parse(raw)
    return data && (data.tasks?.length || data.projects?.length)
  } catch {
    return false
  }
}

export const clearV2Data = () => {
  try { localStorage.removeItem(V2_KEY) } catch {}
}

export const loadV2Data = () => {
  try {
    const raw = localStorage.getItem(V2_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export const prepareV2Import = (userId) => {
  const data = loadV2Data()
  if (!data) return null

  const oldInbox = data.projects?.find((p) => p.isSystem)?.id
  const projectIdMap = {}
  if (oldInbox) projectIdMap[oldInbox] = 'inbox'

  const customProjects = (data.projects || [])
    .filter((p) => !p.isSystem)
    .map(transformProject)

  customProjects.forEach((p, i) => {
    const orig = data.projects.filter((x) => !x.isSystem)[i]
    if (orig) projectIdMap[orig.id] = p.id
  })

  const tasks = (data.tasks || []).map((t) => transformTask(t, userId, projectIdMap))

  return { tasks, projects: customProjects }
}
