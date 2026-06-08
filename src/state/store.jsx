import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react'
import { supabase } from '../lib/supabase.js'
import { cacheGet, cacheSet } from '../lib/idb.js'
import { useAuth } from './auth.jsx'
import { newId } from '../utils/id.js'
import { spawnNextRecurring } from './recurring.js'
import { scheduleReminders } from './reminders.js'

const StoreContext = createContext(null)

const PRIORITY_RANK = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 }

const defaultUI = () => ({
  view: 'list',
  selectedList: 'inbox',
  selectedProjectId: null,
  selectedTag: null,
  selectedLifeArea: null,
  search: '',
  sort: 'order',
  groupBy: 'bucket',
  editingId: null,
  ready: false,
})

const emptyData = () => ({
  tasks: [],
  projects: [],
  habits: [],
  habitLogs: [],
  goals: [],
  journal: [],
  mits: [],
  focusSessions: [],
  weeklyReviews: [],
  achievements: [],
  timeEntries: [],
  templates: [],
  settings: {
    theme: 'system',
    defaultView: 'inbox',
    weekStart: 1,
    accentColor: '#4f46e5',
    lifeAreas: ['Health', 'Career', 'Relationships', 'Finance', 'Fun', 'Growth', 'Environment'],
  },
  profile: null,
})

const sortTasks = (tasks, sort) => {
  const arr = [...tasks]
  switch (sort) {
    case 'order':
      return arr.sort((a, b) => a.order - b.order)
    case 'priority':
      return arr.sort((a, b) => {
        const dp = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
        return dp !== 0 ? dp : a.order - b.order
      })
    case 'dueDate':
      return arr.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return a.order - b.order
        if (!a.dueDate) return 1
        if (!b.dueDate) return -1
        const dc = (a.dueDate || '').localeCompare(b.dueDate || '')
        return dc !== 0 ? dc : (a.dueTime || '').localeCompare(b.dueTime || '')
      })
    case 'title':
      return arr.sort((a, b) => (a.title || '').localeCompare(b.title || ''))
    case 'createdAt':
      return arr.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    default:
      return arr
  }
}

const taskFromDB = (r) => r && ({
  id: r.id,
  title: r.title,
  description: r.description || '',
  completed: r.completed,
  createdAt: r.created_at,
  completedAt: r.completed_at,
  projectId: r.project_id,
  priority: r.priority,
  dueDate: r.due_date,
  dueTime: r.due_time,
  recurring: r.recurring,
  reminderMinutesBefore: r.reminder_minutes_before,
  status: r.status,
  order: r.order_idx,
  tags: r.tags || [],
  subtasks: r.subtasks || [],
  lifeArea: r.life_area,
  goalId: r.goal_id,
  energy: r.energy,
  estimateMinutes: r.estimate_minutes,
  user_id: r.user_id,
})

const taskToDB = (t) => {
  const out = {}
  if ('title' in t) out.title = t.title
  if ('description' in t) out.description = t.description
  if ('completed' in t) out.completed = t.completed
  if ('completedAt' in t) out.completed_at = t.completedAt
  if ('projectId' in t) out.project_id = t.projectId
  if ('priority' in t) out.priority = t.priority
  if ('dueDate' in t) out.due_date = t.dueDate
  if ('dueTime' in t) out.due_time = t.dueTime
  if ('recurring' in t) out.recurring = t.recurring
  if ('reminderMinutesBefore' in t) out.reminder_minutes_before = t.reminderMinutesBefore
  if ('status' in t) out.status = t.status
  if ('order' in t) out.order_idx = t.order
  if ('tags' in t) out.tags = t.tags
  if ('subtasks' in t) out.subtasks = t.subtasks
  if ('lifeArea' in t) out.life_area = t.lifeArea
  if ('goalId' in t) out.goal_id = t.goalId
  if ('energy' in t) out.energy = t.energy
  if ('estimateMinutes' in t) out.estimate_minutes = t.estimateMinutes
  return out
}

const projectFromDB = (r) => r && ({
  id: r.id,
  name: r.name,
  color: r.color,
  order: r.order_idx,
  isSystem: r.is_system,
  lifeArea: r.life_area,
  archived: r.archived,
  user_id: r.user_id,
})

const projectToDB = (p) => {
  const out = {}
  if ('name' in p) out.name = p.name
  if ('color' in p) out.color = p.color
  if ('order' in p) out.order_idx = p.order
  if ('lifeArea' in p) out.life_area = p.lifeArea
  if ('archived' in p) out.archived = p.archived
  return out
}

const habitFromDB = (r) => r && ({
  id: r.id,
  name: r.name,
  description: r.description,
  color: r.color,
  icon: r.icon,
  frequency: r.frequency,
  targetCount: r.target_count,
  daysOfWeek: r.days_of_week || [],
  reminderTime: r.reminder_time,
  lifeArea: r.life_area,
  archived: r.archived,
  order: r.order_idx,
  createdAt: r.created_at,
})

const habitLogFromDB = (r) => r && ({
  id: r.id,
  habitId: r.habit_id,
  completedAt: r.completed_at,
  logDate: r.log_date,
  note: r.note,
})

const goalFromDB = (r) => r && ({
  id: r.id,
  title: r.title,
  description: r.description,
  lifeArea: r.life_area,
  targetDate: r.target_date,
  status: r.status,
  color: r.color,
  order: r.order_idx,
  createdAt: r.created_at,
  completedAt: r.completed_at,
})

const journalFromDB = (r) => r && ({
  id: r.id,
  entryDate: r.entry_date,
  mood: r.mood,
  energy: r.energy,
  win: r.win,
  lesson: r.lesson,
  notes: r.notes,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
})

const mitFromDB = (r) => r && ({
  id: r.id,
  taskId: r.task_id,
  mitDate: r.mit_date,
  position: r.position,
  completed: r.completed,
  createdAt: r.created_at,
})

const focusFromDB = (r) => r && ({
  id: r.id,
  taskId: r.task_id,
  habitId: r.habit_id,
  startedAt: r.started_at,
  endedAt: r.ended_at,
  durationMinutes: r.duration_minutes,
  completed: r.completed,
})

const reviewFromDB = (r) => r && ({
  id: r.id,
  weekStarting: r.week_starting,
  wins: r.wins,
  drained: r.drained,
  dropNext: r.drop_next,
  topThree: r.top_three,
  gratitude: r.gratitude,
  createdAt: r.created_at,
})

const achievementFromDB = (r) => r && ({
  id: r.id,
  code: r.code,
  earnedAt: r.earned_at,
})

const timeEntryFromDB = (r) => r && ({
  id: r.id,
  taskId: r.task_id,
  startedAt: r.started_at,
  endedAt: r.ended_at,
  durationMinutes: r.duration_minutes,
  note: r.note,
})

const templateFromDB = (r) => r && ({
  id: r.id,
  name: r.name,
  type: r.type,
  payload: r.payload,
  createdAt: r.created_at,
})

function reducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return { ...state, ...action.payload, ui: { ...defaultUI(), ...state.ui, ...(action.payload.ui || {}) } }
    case 'SET_UI':
      return { ...state, ui: { ...state.ui, ...action.patch } }
    case 'SET_READY':
      return { ...state, ui: { ...state.ui, ready: true } }
    case 'TASKS_SET':
      return { ...state, tasks: action.tasks }
    case 'TASK_INSERT':
      return { ...state, tasks: [action.task, ...state.tasks.filter((t) => t.id !== action.task.id)] }
    case 'TASK_UPDATE':
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, ...action.patch } : t)) }
    case 'TASK_DELETE':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) }
    case 'PROJECTS_SET':
      return { ...state, projects: action.projects }
    case 'PROJECT_INSERT':
      return { ...state, projects: [...state.projects.filter((p) => p.id !== action.project.id), action.project] }
    case 'PROJECT_UPDATE':
      return { ...state, projects: state.projects.map((p) => (p.id === action.id ? { ...p, ...action.patch } : p)) }
    case 'PROJECT_DELETE':
      return { ...state, projects: state.projects.filter((p) => p.id !== action.id) }
    case 'HABITS_SET':
      return { ...state, habits: action.habits }
    case 'HABIT_INSERT':
      return { ...state, habits: [action.habit, ...state.habits.filter((h) => h.id !== action.habit.id)] }
    case 'HABIT_UPDATE':
      return { ...state, habits: state.habits.map((h) => (h.id === action.id ? { ...h, ...action.patch } : h)) }
    case 'HABIT_DELETE':
      return { ...state, habits: state.habits.filter((h) => h.id !== action.id) }
    case 'HABIT_LOGS_SET':
      return { ...state, habitLogs: action.logs }
    case 'HABIT_LOG_INSERT':
      return { ...state, habitLogs: [action.log, ...state.habitLogs.filter((l) => l.id !== action.log.id)] }
    case 'HABIT_LOG_DELETE':
      return { ...state, habitLogs: state.habitLogs.filter((l) => l.id !== action.id) }
    case 'GOALS_SET':
      return { ...state, goals: action.goals }
    case 'GOAL_INSERT':
      return { ...state, goals: [action.goal, ...state.goals.filter((g) => g.id !== action.goal.id)] }
    case 'GOAL_UPDATE':
      return { ...state, goals: state.goals.map((g) => (g.id === action.id ? { ...g, ...action.patch } : g)) }
    case 'GOAL_DELETE':
      return { ...state, goals: state.goals.filter((g) => g.id !== action.id) }
    case 'JOURNAL_SET':
      return { ...state, journal: action.journal }
    case 'JOURNAL_UPSERT':
      return { ...state, journal: [...state.journal.filter((j) => j.id !== action.entry.id), action.entry] }
    case 'MITS_SET':
      return { ...state, mits: action.mits }
    case 'MIT_UPSERT':
      return { ...state, mits: [...state.mits.filter((m) => m.id !== action.mit.id), action.mit] }
    case 'MIT_DELETE':
      return { ...state, mits: state.mits.filter((m) => m.id !== action.id) }
    case 'FOCUS_SET':
      return { ...state, focusSessions: action.sessions }
    case 'FOCUS_INSERT':
      return { ...state, focusSessions: [action.session, ...state.focusSessions.filter((s) => s.id !== action.session.id)] }
    case 'REVIEWS_SET':
      return { ...state, weeklyReviews: action.reviews }
    case 'REVIEW_UPSERT':
      return { ...state, weeklyReviews: [...state.weeklyReviews.filter((r) => r.id !== action.review.id), action.review] }
    case 'ACHIEVEMENTS_SET':
      return { ...state, achievements: action.achievements }
    case 'TIME_SET':
      return { ...state, timeEntries: action.entries }
    case 'TIME_INSERT':
      return { ...state, timeEntries: [action.entry, ...state.timeEntries.filter((e) => e.id !== action.entry.id)] }
    case 'TIME_UPDATE':
      return { ...state, timeEntries: state.timeEntries.map((e) => (e.id === action.id ? { ...e, ...action.patch } : e)) }
    case 'TIME_DELETE':
      return { ...state, timeEntries: state.timeEntries.filter((e) => e.id !== action.id) }
    case 'TEMPLATES_SET':
      return { ...state, templates: action.templates }
    case 'TEMPLATE_INSERT':
      return { ...state, templates: [action.template, ...state.templates.filter((t) => t.id !== action.template.id)] }
    case 'TEMPLATE_DELETE':
      return { ...state, templates: state.templates.filter((t) => t.id !== action.id) }
    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.patch } }
    case 'SET_PROFILE':
      return { ...state, profile: action.profile, settings: mergeSettings(state.settings, action.profile) }
    case 'CLEAR_ALL':
      return { ...emptyData(), ui: defaultUI() }
    default:
      return state
  }
}

const mergeSettings = (current, profile) => {
  if (!profile) return current
  return {
    ...current,
    theme: profile.theme || current.theme,
    defaultView: profile.default_view || current.defaultView,
    weekStart: profile.week_start ?? current.weekStart,
    accentColor: profile.accent_color || current.accentColor,
    lifeAreas: profile.life_areas || current.lifeAreas,
    ...(profile.settings || {}),
  }
}

const CACHE_KEY = 'state'

export function StoreProvider({ children }) {
  const { user } = useAuth()
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    ...emptyData(),
    ui: defaultUI(),
  }))
  const stateRef = useRef(state)
  stateRef.current = state
  const recentlyChanged = useRef(new Map())

  const markChanged = (ids) => {
    const now = Date.now()
    ids.forEach((id) => recentlyChanged.current.set(id, now))
  }

  const isRecent = (id) => {
    const ts = recentlyChanged.current.get(id)
    if (!ts) return false
    if (Date.now() - ts > 3000) {
      recentlyChanged.current.delete(id)
      return false
    }
    return true
  }

  useEffect(() => {
    if (!user) {
      dispatch({ type: 'CLEAR_ALL' })
      return
    }

    let mounted = true
    let channel

    ;(async () => {
      const cached = await cacheGet(CACHE_KEY + ':' + user.id)
      if (cached && mounted) {
        dispatch({ type: 'HYDRATE', payload: cached })
      }

      await loadAll(dispatch, user.id)
      if (!mounted) return
      dispatch({ type: 'SET_READY' })

      const fresh = stateRef.current
      cacheSet(CACHE_KEY + ':' + user.id, fresh).catch(() => {})

      channel = subscribeRealtime(user.id, dispatch, isRecent)
    })()

    return () => {
      mounted = false
      if (channel) supabase.removeChannel(channel)
    }
  }, [user?.id])

  useEffect(() => {
    scheduleReminders(state.tasks)
  }, [state.tasks])

  useEffect(() => {
    if (user && state.ui.ready) {
      const fresh = stateRef.current
      cacheSet(CACHE_KEY + ':' + user.id, {
        tasks: fresh.tasks,
        projects: fresh.projects,
        habits: fresh.habits,
        habitLogs: fresh.habitLogs,
        goals: fresh.goals,
        journal: fresh.journal,
        mits: fresh.mits,
        focusSessions: fresh.focusSessions,
        weeklyReviews: fresh.weeklyReviews,
        achievements: fresh.achievements,
        timeEntries: fresh.timeEntries,
        templates: fresh.templates,
        settings: fresh.settings,
        profile: fresh.profile,
        ui: fresh.ui,
      }).catch(() => {})
    }
  }, [
    user?.id,
    state.tasks, state.projects, state.habits, state.habitLogs, state.goals,
    state.journal, state.mits, state.focusSessions, state.weeklyReviews,
    state.achievements, state.timeEntries, state.templates, state.settings,
    state.profile, state.ui.ready,
  ])

  const actions = useMemo(() => makeActions({
    user,
    dispatch,
    stateRef,
    markChanged,
    isRecent,
  }), [user?.id])

  const value = useMemo(() => ({ state, actions }), [state, actions])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

async function loadAll(dispatch, userId) {
  const [
    { data: tasks },
    { data: projects },
    { data: habits },
    { data: habitLogs },
    { data: goals },
    { data: journal },
    { data: mits },
    { data: focusSessions },
    { data: weeklyReviews },
    { data: achievements },
    { data: timeEntries },
    { data: templates },
    { data: profile },
  ] = await Promise.all([
    supabase.from('tasks').select('*').eq('user_id', userId).order('order_idx', { ascending: true }),
    supabase.from('projects').select('*').eq('user_id', userId).order('order_idx', { ascending: true }),
    supabase.from('habits').select('*').eq('user_id', userId).order('order_idx', { ascending: true }),
    supabase.from('habit_logs').select('*').eq('user_id', userId).order('log_date', { ascending: false }).limit(500),
    supabase.from('goals').select('*').eq('user_id', userId).order('order_idx', { ascending: true }),
    supabase.from('journal_entries').select('*').eq('user_id', userId).order('entry_date', { ascending: false }).limit(365),
    supabase.from('mits').select('*').eq('user_id', userId).order('mit_date', { ascending: false }).limit(30),
    supabase.from('focus_sessions').select('*').eq('user_id', userId).order('started_at', { ascending: false }).limit(200),
    supabase.from('weekly_reviews').select('*').eq('user_id', userId).order('week_starting', { ascending: false }).limit(52),
    supabase.from('achievements').select('*').eq('user_id', userId),
    supabase.from('time_entries').select('*').eq('user_id', userId).order('started_at', { ascending: false }).limit(500),
    supabase.from('templates').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
  ])

  dispatch({ type: 'TASKS_SET', tasks: (tasks || []).map(taskFromDB) })
  dispatch({ type: 'PROJECTS_SET', projects: (projects || []).map(projectFromDB) })
  dispatch({ type: 'HABITS_SET', habits: (habits || []).map(habitFromDB) })
  dispatch({ type: 'HABIT_LOGS_SET', logs: (habitLogs || []).map(habitLogFromDB) })
  dispatch({ type: 'GOALS_SET', goals: (goals || []).map(goalFromDB) })
  dispatch({ type: 'JOURNAL_SET', journal: (journal || []).map(journalFromDB) })
  dispatch({ type: 'MITS_SET', mits: (mits || []).map(mitFromDB) })
  dispatch({ type: 'FOCUS_SET', sessions: (focusSessions || []).map(focusFromDB) })
  dispatch({ type: 'REVIEWS_SET', reviews: (weeklyReviews || []).map(reviewFromDB) })
  dispatch({ type: 'ACHIEVEMENTS_SET', achievements: (achievements || []).map(achievementFromDB) })
  dispatch({ type: 'TIME_SET', entries: (timeEntries || []).map(timeEntryFromDB) })
  dispatch({ type: 'TEMPLATES_SET', templates: (templates || []).map(templateFromDB) })
  if (profile) dispatch({ type: 'SET_PROFILE', profile })
}

function subscribeRealtime(userId, dispatch, isRecent) {
  const ch = supabase
    .channel(`user-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (isRecent(payload.new?.id || payload.old?.id)) return
        if (payload.eventType === 'INSERT') dispatch({ type: 'TASK_INSERT', task: taskFromDB(payload.new) })
        else if (payload.eventType === 'UPDATE') dispatch({ type: 'TASK_UPDATE', id: payload.new.id, patch: taskFromDB(payload.new) })
        else if (payload.eventType === 'DELETE') dispatch({ type: 'TASK_DELETE', id: payload.old.id })
      })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'projects', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (isRecent(payload.new?.id || payload.old?.id)) return
        if (payload.eventType === 'INSERT') dispatch({ type: 'PROJECT_INSERT', project: projectFromDB(payload.new) })
        else if (payload.eventType === 'UPDATE') dispatch({ type: 'PROJECT_UPDATE', id: payload.new.id, patch: projectFromDB(payload.new) })
        else if (payload.eventType === 'DELETE') dispatch({ type: 'PROJECT_DELETE', id: payload.old.id })
      })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'habits', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (isRecent(payload.new?.id || payload.old?.id)) return
        if (payload.eventType === 'INSERT') dispatch({ type: 'HABIT_INSERT', habit: habitFromDB(payload.new) })
        else if (payload.eventType === 'UPDATE') dispatch({ type: 'HABIT_UPDATE', id: payload.new.id, patch: habitFromDB(payload.new) })
        else if (payload.eventType === 'DELETE') dispatch({ type: 'HABIT_DELETE', id: payload.old.id })
      })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'habit_logs', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (isRecent(payload.new?.id || payload.old?.id)) return
        if (payload.eventType === 'INSERT') dispatch({ type: 'HABIT_LOG_INSERT', log: habitLogFromDB(payload.new) })
        else if (payload.eventType === 'DELETE') dispatch({ type: 'HABIT_LOG_DELETE', id: payload.old.id })
      })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'goals', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (isRecent(payload.new?.id || payload.old?.id)) return
        if (payload.eventType === 'INSERT') dispatch({ type: 'GOAL_INSERT', goal: goalFromDB(payload.new) })
        else if (payload.eventType === 'UPDATE') dispatch({ type: 'GOAL_UPDATE', id: payload.new.id, patch: goalFromDB(payload.new) })
        else if (payload.eventType === 'DELETE') dispatch({ type: 'GOAL_DELETE', id: payload.old.id })
      })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'journal_entries', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (isRecent(payload.new?.id || payload.old?.id)) return
        if (['INSERT', 'UPDATE'].includes(payload.eventType)) dispatch({ type: 'JOURNAL_UPSERT', entry: journalFromDB(payload.new) })
      })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'mits', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (isRecent(payload.new?.id || payload.old?.id)) return
        if (['INSERT', 'UPDATE'].includes(payload.eventType)) dispatch({ type: 'MIT_UPSERT', mit: mitFromDB(payload.new) })
        else if (payload.eventType === 'DELETE') dispatch({ type: 'MIT_DELETE', id: payload.old.id })
      })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'focus_sessions', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (isRecent(payload.new?.id || payload.old?.id)) return
        if (payload.eventType === 'INSERT') dispatch({ type: 'FOCUS_INSERT', session: focusFromDB(payload.new) })
      })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'weekly_reviews', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (isRecent(payload.new?.id || payload.old?.id)) return
        if (['INSERT', 'UPDATE'].includes(payload.eventType)) dispatch({ type: 'REVIEW_UPSERT', review: reviewFromDB(payload.new) })
      })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'time_entries', filter: `user_id=eq.${userId}` },
      (payload) => {
        if (isRecent(payload.new?.id || payload.old?.id)) return
        if (payload.eventType === 'INSERT') dispatch({ type: 'TIME_INSERT', entry: timeEntryFromDB(payload.new) })
        else if (payload.eventType === 'UPDATE') dispatch({ type: 'TIME_UPDATE', id: payload.new.id, patch: timeEntryFromDB(payload.new) })
        else if (payload.eventType === 'DELETE') dispatch({ type: 'TIME_DELETE', id: payload.old.id })
      })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
      (payload) => {
        if (payload.eventType === 'UPDATE') dispatch({ type: 'SET_PROFILE', profile: payload.new })
      })
    .subscribe()

  return ch
}

function makeActions({ user, dispatch, stateRef, markChanged, isRecent }) {
  const requireUser = () => {
    if (!user) throw new Error('Not authenticated')
    return user.id
  }

  const resolveProjectId = (id) => {
    if (id !== 'inbox') return id
    const inbox = stateRef.current.projects.find((p) => p.isSystem)
    return inbox?.id || id
  }

  const buildTask = (patch = {}) => ({
    id: newId(),
    title: '',
    description: '',
    completed: false,
    createdAt: new Date().toISOString(),
    completedAt: null,
    projectId: 'inbox',
    priority: 'none',
    dueDate: null,
    dueTime: null,
    recurring: null,
    reminderMinutesBefore: 0,
    status: 'backlog',
    order: Date.now(),
    tags: [],
    subtasks: [],
    lifeArea: null,
    goalId: null,
    energy: null,
    estimateMinutes: null,
    ...patch,
  })

  return {
    setUI: (patch) => dispatch({ type: 'SET_UI', patch }),

    addTask: async (patch) => {
      const userId = requireUser()
      const task = buildTask({ ...patch, user_id: userId, projectId: resolveProjectId(patch.projectId ?? 'inbox') })
      dispatch({ type: 'TASK_INSERT', task })
      markChanged([task.id])
      const row = { ...taskToDB(task), user_id: userId }
      const { data, error } = await supabase.from('tasks').insert(row).select().single()
      if (error) { console.error('addTask error', error); return null }
      if (data) {
        dispatch({ type: 'TASK_UPDATE', id: task.id, patch: taskFromDB(data) })
        markChanged([task.id])
      }
      return data
    },

    updateTask: async (id, patch) => {
      const resolved = 'projectId' in patch ? { ...patch, projectId: resolveProjectId(patch.projectId) } : patch
      dispatch({ type: 'TASK_UPDATE', id, patch: resolved })
      markChanged([id])
      const row = taskToDB(resolved)
      const { error } = await supabase.from('tasks').update(row).eq('id', id)
      if (error) console.error('updateTask error', error)
    },

    deleteTask: async (id) => {
      dispatch({ type: 'TASK_DELETE', id })
      markChanged([id])
      const { error } = await supabase.from('tasks').delete().eq('id', id)
      if (error) console.error('deleteTask error', error)
    },

    toggleTask: async (id) => {
      const tasks = stateRef.current.tasks
      const t = tasks.find((x) => x.id === id)
      if (!t) return
      const completed = !t.completed
      const patch = {
        completed,
        completedAt: completed ? new Date().toISOString() : null,
      }
      dispatch({ type: 'TASK_UPDATE', id, patch })
      markChanged([id])
      const { error } = await supabase.from('tasks').update(taskToDB(patch)).eq('id', id)
      if (error) console.error('toggleTask error', error)

      if (completed && t.recurring) {
        const next = spawnNextRecurring(t)
        if (next) {
          const seeded = { ...buildTask({ user_id: requireUser() }), ...next, id: newId() }
          dispatch({ type: 'TASK_INSERT', task: seeded })
          markChanged([seeded.id])
          const { error: e2 } = await supabase.from('tasks').insert(taskToDB(seeded))
          if (e2) console.error('spawn recurring error', e2)
        }
      }
    },

    reorderTasks: async (ids) => {
      const updates = ids.map((id, i) => ({ id, order: i }))
      const localPatches = new Map(updates.map((u) => [u.id, { order: u.order }]))
      dispatch({
        type: 'TASKS_SET',
        tasks: stateRef.current.tasks.map((t) =>
          localPatches.has(t.id) ? { ...t, ...localPatches.get(t.id) } : t
        ),
      })
      markChanged(ids)
      await Promise.all(updates.map((u) =>
        supabase.from('tasks').update({ order_idx: u.order }).eq('id', u.id)
      ))
    },

    addSubtask: async (id, text) => {
      const t = stateRef.current.tasks.find((x) => x.id === id)
      if (!t) return
      const subtasks = [...(t.subtasks || []), { id: newId(), text, completed: false }]
      await actions.updateTask(id, { subtasks })
    },

    updateSubtask: async (id, subId, patch) => {
      const t = stateRef.current.tasks.find((x) => x.id === id)
      if (!t) return
      const subtasks = (t.subtasks || []).map((s) => (s.id === subId ? { ...s, ...patch } : s))
      await actions.updateTask(id, { subtasks })
    },

    deleteSubtask: async (id, subId) => {
      const t = stateRef.current.tasks.find((x) => x.id === id)
      if (!t) return
      const subtasks = (t.subtasks || []).filter((s) => s.id !== subId)
      await actions.updateTask(id, { subtasks })
    },

    addProject: async (name, color) => {
      const userId = requireUser()
      const order = stateRef.current.projects.filter((p) => !p.isSystem).length
      const project = {
        id: newId(),
        user_id: userId,
        name,
        color: color || '#4f46e5',
        order,
        isSystem: false,
        lifeArea: null,
        archived: false,
      }
      dispatch({ type: 'PROJECT_INSERT', project })
      markChanged([project.id])
      const { error } = await supabase.from('projects').insert(projectToDB(project))
      if (error) console.error('addProject error', error)
    },

    updateProject: async (id, patch) => {
      dispatch({ type: 'PROJECT_UPDATE', id, patch })
      markChanged([id])
      const { error } = await supabase.from('projects').update(projectToDB(patch)).eq('id', id)
      if (error) console.error('updateProject error', error)
    },

    deleteProject: async (id) => {
      const p = stateRef.current.projects.find((x) => x.id === id)
      if (p?.isSystem) return
      dispatch({ type: 'PROJECT_DELETE', id })
      markChanged([id])
      const { error } = await supabase.from('projects').delete().eq('id', id)
      if (error) console.error('deleteProject error', error)
      const affected = stateRef.current.tasks.filter((t) => t.projectId === id)
      for (const t of affected) {
        await actions.updateTask(t.id, { projectId: 'inbox' })
      }
    },

    addTag: () => {},
    deleteTag: async (name) => {
      const affected = stateRef.current.tasks.filter((t) => (t.tags || []).includes(name))
      for (const t of affected) {
        await actions.updateTask(t.id, { tags: t.tags.filter((x) => x !== name) })
      }
    },

    clearCompleted: async () => {
      const done = stateRef.current.tasks.filter((t) => t.completed)
      if (done.length === 0) return
      const ids = done.map((t) => t.id)
      dispatch({ type: 'TASKS_SET', tasks: stateRef.current.tasks.filter((t) => !t.completed) })
      markChanged(ids)
      const { error } = await supabase.from('tasks').delete().in('id', ids)
      if (error) console.error('clearCompleted error', error)
    },

    setSettings: async (patch) => {
      dispatch({ type: 'SET_SETTINGS', patch })
      const userId = requireUser()
      const dbPatch = {}
      if ('theme' in patch) dbPatch.theme = patch.theme
      if ('defaultView' in patch) dbPatch.default_view = patch.defaultView
      if ('weekStart' in patch) dbPatch.week_start = patch.weekStart
      if ('accentColor' in patch) dbPatch.accent_color = patch.accentColor
      if ('lifeAreas' in patch) dbPatch.life_areas = patch.lifeAreas
      if (Object.keys(dbPatch).length === 0) return
      const { error } = await supabase.from('profiles').update(dbPatch).eq('id', userId)
      if (error) console.error('setSettings error', error)
    },

    sortTasks: (tasks) => sortTasks(tasks, stateRef.current.ui.sort),

    importData: async (data) => {
      const userId = requireUser()
      if (data.tasks?.length) {
        const rows = data.tasks
          .filter((t) => !t._deleted)
          .map((t) => ({
            ...taskToDB(t),
            id: newId(),
            user_id: userId,
            order_idx: typeof t.order === 'number' ? t.order : Date.now(),
          }))
        const { data: inserted, error } = await supabase.from('tasks').insert(rows).select()
        if (error) console.error('import tasks', error)
        if (inserted) dispatch({ type: 'TASKS_SET', tasks: inserted.map(taskFromDB) })
      }
      if (data.projects?.length) {
        const custom = data.projects
          .filter((p) => !p.isSystem)
          .map((p) => ({
            ...projectToDB(p),
            id: newId(),
            user_id: userId,
          }))
        if (custom.length) {
          const { data: inserted, error } = await supabase.from('projects').insert(custom).select()
          if (error) console.error('import projects', error)
          if (inserted) {
            const oldInbox = stateRef.current.projects.find((p) => p.isSystem)?.id
            const updatedTasks = stateRef.current.tasks.map((t) => {
              if (t.projectId === oldInbox) return { ...t, projectId: 'inbox' }
              return t
            })
            dispatch({ type: 'PROJECTS_SET', projects: [...stateRef.current.projects, ...inserted.map(projectFromDB)] })
            dispatch({ type: 'TASKS_SET', tasks: updatedTasks })
          }
        }
      }
    },

    exportCloud: async () => {
      const { data: tasks } = await supabase.from('tasks').select('*').eq('user_id', requireUser())
      const { data: projects } = await supabase.from('projects').select('*').eq('user_id', requireUser())
      return {
        exportedAt: new Date().toISOString(),
        tasks: (tasks || []).map(taskFromDB),
        projects: (projects || []).map(projectFromDB),
      }
    },
  }
}

export const useStore = () => {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
