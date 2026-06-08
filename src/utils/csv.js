const escape = (v) => {
  const s = String(v ?? '')
  if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"'
  return s
}

export const tasksToCSV = (tasks, projects) => {
  const projectName = (id) => projects.find((p) => p.id === id)?.name || ''
  const header = [
    'title', 'description', 'completed', 'priority', 'project',
    'tags', 'dueDate', 'dueTime', 'recurring', 'subtasks', 'createdAt', 'completedAt',
  ]
  const rows = tasks.map((t) => [
    t.title,
    t.description || '',
    t.completed ? 'true' : 'false',
    t.priority || 'none',
    projectName(t.projectId),
    (t.tags || []).join('|'),
    t.dueDate || '',
    t.dueTime || '',
    t.recurring ? t.recurring.type : '',
    (t.subtasks || []).map((s) => `${s.completed ? '[x]' : '[ ]'} ${s.text}`).join(' || '),
    t.createdAt || '',
    t.completedAt || '',
  ])
  return [header, ...rows].map((r) => r.map(escape).join(',')).join('\n')
}
