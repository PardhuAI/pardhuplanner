import { useEffect } from 'react'
import { useStore } from './store.jsx'

const isEditable = (el) => {
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable
}

export const useShortcuts = (handlers) => {
  const { actions } = useStore()

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (isEditable(e.target)) return

      if (e.key === '?') return handlers.showHelp?.()
      if (e.key === '/') { e.preventDefault(); return handlers.focusSearch?.() }
      if (e.key === 'n') return handlers.newTask?.()
      if (e.key === 'Escape') return handlers.close?.()
      if (e.key === '1') return actions.setUI({ view: 'list', selectedList: 'inbox' })
      if (e.key === '2') return actions.setUI({ view: 'list', selectedList: 'today' })
      if (e.key === '3') return actions.setUI({ view: 'list', selectedList: 'upcoming' })
      if (e.key === '4') return actions.setUI({ view: 'kanban' })
      if (e.key === '5') return actions.setUI({ view: 'calendar' })
      if (e.key === '6') return actions.setUI({ view: 'stats' })
      if (e.key === 'i') return actions.setUI({ view: 'list', selectedList: 'inbox' })
      if (e.key === 't') return actions.setUI({ view: 'list', selectedList: 'today' })
      if (e.key === 'u') return actions.setUI({ view: 'list', selectedList: 'upcoming' })
      if (e.key === 'a') return actions.setUI({ view: 'list', selectedList: 'all' })
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handlers, actions])
}
