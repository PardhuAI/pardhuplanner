# Setup Guide — Personal Growth Planner

This guide walks you through getting the planner running locally and deploying it to Vercel. Total time: ~15 minutes.

---

## 1. Create a free Supabase project (5 min)

1. Go to [https://supabase.com](https://supabase.com) and sign up (free, no credit card)
2. Click **"New Project"**
3. Pick a name (e.g. `my-planner`), a strong database password, and the region closest to you
4. Wait ~1 minute for the project to provision

## 2. Run the database schema (2 min)

1. In your Supabase project, click **SQL Editor** in the left sidebar
2. Click **"New query"**
3. Open the file `supabase/schema.sql` from this repo, copy its entire contents, paste into the editor
4. Click **Run** (or press `Ctrl/Cmd + Enter`)
5. You should see "Success. No rows returned" — the schema is now installed with all 13 tables, RLS policies, triggers, and realtime enabled for all future milestones.

> **Note:** This single SQL file creates tables for ALL upcoming milestones (M2–M5). You only run it once.

## 3. (Optional) Disable email confirmation for personal use (1 min)

By default, Supabase requires users to click a verification link in their email before they can sign in. For a personal app where you control both sides, this is friction. To skip it:

1. In Supabase dashboard: **Authentication** → **Providers** → **Email**
2. Toggle **"Confirm email"** OFF
3. Click **Save**

If you leave it ON, the signup flow will show a "check your email" screen and you'll need to click the link. Both work — your call.

## 4. Configure environment variables (2 min)

1. In your Supabase project: **Settings** → **API**
2. Copy two values:
   - **Project URL** (looks like `https://abcdefghijk.supabase.co`)
   - **anon public key** (a long JWT starting with `eyJhbGciOi...`)
3. In the project root, copy the example env file:
   ```bash
   cp .env.example .env.local
   ```
4. Open `.env.local` and paste your values:
   ```
   VITE_SUPABASE_URL=https://abcdefghijk.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```

> **Security note:** The `anon` key is safe to ship to the browser. Security comes from Row Level Security (RLS), not from hiding this key. The `service_role` key should NEVER be exposed to the frontend.

## 5. Run locally (1 min)

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) (or whatever port Vite reports).

You should see the **Sign in** screen. Click **"Create an account"**, enter your email + a password (min 6 chars), and you're in.

### If you had data in v2 (localStorage)

On first login, you'll see a prompt: **"Bring your old data?"** — click **Import my data** to migrate your existing v2 tasks and projects into your new cloud account. The local copy is then cleared.

## 6. Deploy to Vercel (5 min)

1. Push this repo to GitHub (if you haven't already):
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   gh repo create my-planner --public --source=. --remote=origin --push
   ```
   (Or use the GitHub web UI to create the repo and push.)

2. Go to [https://vercel.com](https://vercel.com) and sign in with GitHub
3. Click **"Add New… → Project"**
4. Import your repo
5. Vercel auto-detects Vite. Before clicking **Deploy**, click **"Environment Variables"** and add:
   - `VITE_SUPABASE_URL` → your Project URL
   - `VITE_SUPABASE_ANON_KEY` → your anon public key
6. Click **Deploy**
7. After ~30 seconds you'll get a live URL like `https://my-planner.vercel.app`

### Update Supabase redirect URLs

For email verification and password reset to work on your deployed site:

1. Supabase dashboard → **Authentication** → **URL Configuration**
2. Add your Vercel URL to **"Site URL"** and **"Redirect URLs"**:
   - `https://my-planner.vercel.app`
   - `https://my-planner.vercel.app/**` (wildcard)
3. Save

## 7. (Optional) Add a custom domain

In Vercel project → **Settings** → **Domains**, add your domain. Then update the Supabase Site URL to match.

---

## What you have now

After completing this guide:

- ✅ All your v2 features (tasks, projects, tags, list/kanban/calendar/stats views)
- ✅ Email + password auth (only you can see your data — RLS is on)
- ✅ Cloud sync — same data on phone, laptop, anywhere
- ✅ Real-time — open two tabs, edits appear instantly
- ✅ IndexedDB cache — instant loads even on slow networks
- ✅ Production deployment on Vercel
- ✅ Database ready for M2 (habits, goals), M3 (journal, pomodoro, MITs), M4 (insights, achievements), M5 (time tracking, templates)

## Troubleshooting

**"Supabase not configured" splash on load**
- You forgot to create `.env.local`, or the env vars are wrong. Check the file exists and has no typos.

**Signup succeeds but nothing happens / "Check your email" loops**
- Either you didn't disable email confirmation, OR your Supabase Site URL is wrong. Check **Authentication → URL Configuration** and add `http://localhost:5173` for local dev.

**"new row violates row-level security policy"**
- You didn't run the full `supabase/schema.sql`. Re-run it.

**Realtime not syncing between tabs**
- Check the Supabase dashboard → **Database** → **Replication** — make sure the tables are listed under the `supabase_realtime` publication. The schema includes `alter publication supabase_realtime add table ...` for each table.

**Build fails on Vercel with "Missing environment variables"**
- Make sure you added the env vars in Vercel project settings before deploying, not just in `.env.local`.

**Migration from v2 didn't bring everything**
- Check the browser console. The v2 key is `todo-app:state:v1`. Open DevTools → Application → Local Storage to inspect.

---

## Daily workflow

1. `npm run dev` for local development
2. Edit code, Vite hot-reloads
3. `npm run build` before deploying to verify production build
4. `git push` → Vercel auto-deploys

## Files you'll edit most

- `src/components/` — UI components (one per file)
- `src/state/store.jsx` — data layer, actions
- `src/state/auth.jsx` — authentication
- `src/styles.css` — styling (one big file, all design tokens at the top)
- `src/utils/` — small pure-function helpers

## Files you should NOT touch

- `supabase/schema.sql` — re-running this will drop and recreate everything. Only edit if you know what you're doing.
- `vercel.json` — already configured correctly for Vite.

---

## Next milestone: M2 — Foundations

When you're ready, the next milestone adds **Life Areas**, **Habits** (with streaks and heatmap), and **Goals with Milestones**. All tables are already in your database from step 2 — only UI needs to be built.
