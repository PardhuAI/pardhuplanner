const STORAGE_KEY = 'todo-app:state:v1'
const SCHEMA_VERSION = 1

export const defaultState = () => ({
  schemaVersion: SCHEMA_VERSION,
  tasks: [],
  projects: [
    { id: 'inbox', name: 'Inbox', color: '#6b7280', order: 0, isSystem: true },
  ],
  tags: [],
  settings: {
    theme: 'system',
    defaultView: 'inbox',
    weekStart: 1,
  },
  ui: {
    view: 'list',
    selectedList: 'inbox',
    selectedProjectId: null,
    selectedTag: null,
    search: '',
    sort: 'order',
    groupBy: 'bucket',
    editingId: null,
  },
})

export const loadState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw)
    if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION) {
      return { ...defaultState(), ...parsed, schemaVersion: SCHEMA_VERSION }
    }
    return {
      ...defaultState(),
      ...parsed,
      ui: { ...defaultState().ui, ...(parsed.ui || {}) },
      settings: { ...defaultState().settings, ...(parsed.settings || {}) },
    }
  } catch {
    return defaultState()
  }
}

let saveTimer = null
export const saveState = (state) => {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try {
      const { ui, ...persisted } = state
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted))
    } catch (e) {
      if (e?.name === 'QuotaExceededError') {
        console.warn('Storage quota exceeded; could not save.')
      }
    }
  }, 200)
}

export const exportJSON = (state) => {
  const { ui, ...data } = state
  return JSON.stringify(data, null, 2)
}

export const importJSON = (text) => {
  const parsed = JSON.parse(text)
  if (typeof parsed !== 'object' || !Array.isArray(parsed.tasks)) {
    throw new Error('Invalid file: missing tasks array.')
  }
  return {
    ...defaultState(),
    tasks: parsed.tasks || [],
    projects: parsed.projects || defaultState().projects,
    tags: parsed.tags || [],
    settings: { ...defaultState().settings, ...(parsed.settings || {}) },
  }
}
