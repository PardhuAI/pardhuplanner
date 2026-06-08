# PardhuPlanner

A personal growth planner — tasks, habits, goals, journal, and insights, all in one cloud-backed app.

Built with React + Vite + Supabase (Postgres + Auth + Realtime).

## Features

### M1 — Foundation (shipped)
- Email + password auth (Supabase)
- Cloud-synced tasks, projects, tags (Postgres + Row Level Security)
- Multi-device sync via Supabase Realtime
- IndexedDB cache for instant loads
- List / Kanban / Calendar / Stats views
- Drag-and-drop reordering
- Search, sort, group by bucket/project/priority
- Dark mode (light / dark / system)
- Recurring tasks with auto-spawn
- Reminders via Web Notifications
- Subtasks with progress bars
- Keyboard shortcuts
- JSON / CSV export, JSON import

### Roadmap
- **M2** — Life Areas, Habits (with streaks and heatmap), Goals + Milestones
- **M3** — Daily Journal, MIT picker, Pomodoro, Quick Capture
- **M4** — Weekly Review wizard, Mood/Energy heatmap, Insights dashboard, Achievements
- **M5** — Time tracking, Templates, Markdown notes, Mobile redesign, Onboarding

## Quick start

```bash
npm install
cp .env.example .env.local
# fill in your Supabase URL and anon key
npm run dev
```

See [`SETUP.md`](./SETUP.md) for the full setup guide (Supabase project creation, schema, deployment to Vercel).

## Tech stack

| Layer | Tool |
|---|---|
| UI | React 18, hand-rolled CSS (no UI lib) |
| Build | Vite |
| Drag-drop | @dnd-kit |
| Date math | date-fns |
| Auth + DB + Realtime | Supabase |
| Offline cache | IndexedDB (idb-keyval) |
| Deploy | Vercel |

## Architecture

```
src/
  App.jsx              root: AuthProvider → StoreProvider → Shell
  state/
    auth.jsx           Supabase auth context
    store.jsx          data layer (Context + useReducer, Supabase-backed)
    migrate.js         v2 localStorage → cloud migration
    recurring.js       recurring task engine
    reminders.js       notification scheduler
    shortcuts.js       global keydown handler
  components/
    auth/              Login, Signup, AuthGate
    Sidebar.jsx        smart lists, projects, tags, user menu
    Topbar.jsx         view switcher, search, sort
    ListView.jsx       grouped/sorted list with drag-drop
    Kanban.jsx         board view with drag-drop
    Calendar.jsx       month grid + day panel
    Stats.jsx          productivity dashboard
    TaskEditor.jsx     full task editor modal
    Settings.jsx       auth, theme, data
  lib/
    supabase.js        Supabase client
    idb.js             IndexedDB cache
  utils/
    date.js, color.js, csv.js, id.js
```

Every action in the store is **optimistic + persisted**: the UI updates instantly, then Supabase is updated. Realtime subscriptions propagate changes from other tabs/devices, with a 3-second ignore window for local echoes.

## Scripts

```bash
npm run dev       # dev server with HMR
npm run build     # production build
npm run preview   # preview production build
node scripts/smoke-test.mjs   # end-to-end test against your Supabase project
```

## License

MIT
