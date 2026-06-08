let timers = []

export const clearReminders = () => {
  timers.forEach(clearTimeout)
  timers = []
}

const notify = (task) => {
  if (typeof Notification === 'undefined') return
  if (Notification.permission !== 'granted') return
  try {
    const n = new Notification(task.title || 'Task reminder', {
      body: task.description || 'Due now',
      tag: task.id,
    })
    setTimeout(() => n.close(), 10000)
  } catch {}
}

export const scheduleReminders = (tasks) => {
  clearReminders()
  if (typeof Notification === 'undefined') return
  if (Notification.permission === 'default') return
  if (Notification.permission !== 'granted') return

  const now = Date.now()
  const horizon = 24 * 60 * 60 * 1000

  tasks.forEach((t) => {
    if (t.completed || !t.dueDate) return
    const [y, m, d] = t.dueDate.split('-').map(Number)
    const [hh, mm] = (t.dueTime || '09:00').split(':').map(Number)
    const due = new Date(y, m - 1, d, hh, mm, 0, 0).getTime()
    const remindAt = due - (t.reminderMinutesBefore || 0) * 60 * 1000
    const delta = remindAt - now
    if (delta > 0 && delta < horizon) {
      timers.push(setTimeout(() => notify(t), delta))
    }
  })
}

export const requestNotificationPermission = async () => {
  if (typeof Notification === 'undefined') return 'unsupported'
  if (Notification.permission !== 'default') return Notification.permission
  try {
    return await Notification.requestPermission()
  } catch {
    return 'denied'
  }
}
