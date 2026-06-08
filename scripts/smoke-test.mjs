import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY

console.log('URL:', url)
console.log('Key format:', key?.startsWith('sb_publishable_') ? 'new publishable' : key?.startsWith('eyJ') ? 'legacy JWT' : 'unknown')
console.log('')

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const log = (label, data, err) => {
  if (err) console.log(`[${label}] ERROR:`, err.message)
  else console.log(`[${label}] OK`, data === undefined ? '' : typeof data === 'object' ? JSON.stringify(data).slice(0, 200) : data)
}

const { data: sessionData, error: sessErr } = await supabase.auth.getSession()
log('getSession', sessionData?.session, sessErr)

const testEmail = `smoketest+${Date.now()}@gmail.com`
const testPassword = 'testpassword123'
const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
  email: testEmail,
  password: testPassword,
})
log('signUp', signUpData?.user?.id, signUpErr)

if (signUpData?.user?.id) {
  const { data: profData, error: profErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', signUpData.user.id)
    .maybeSingle()
  log('select profile (own)', profData?.id, profErr)

  const { data: projData, error: projErr } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', signUpData.user.id)
  log('select projects (own)', `${projData?.length} rows (${projData?.[0]?.name})`, projErr)

  const inboxId = projData?.find((p) => p.is_system)?.id
  if (!inboxId) {
    console.log('[insert task] SKIPPED: no inbox project found')
  } else {
    const newTask = {
      user_id: signUpData.user.id,
      title: 'Smoke test task',
      project_id: inboxId,
      priority: 'none',
      order_idx: Date.now(),
    }
    const { data: insTask, error: insErr } = await supabase
      .from('tasks')
      .insert(newTask)
      .select()
      .single()
    log('insert task', insTask?.id, insErr)

    if (insTask?.id) {
      const { data: updTask, error: updErr } = await supabase
        .from('tasks')
        .update({ completed: true, completed_at: new Date().toISOString() })
        .eq('id', insTask.id)
        .select()
        .single()
      log('update task', updTask?.completed, updErr)

      const { error: delErr } = await supabase
        .from('tasks')
        .delete()
        .eq('id', insTask.id)
      log('delete task', 'OK', delErr)
    }
  }

  const { data: allTasks, error: allErr } = await supabase
    .from('tasks')
    .select('*')
  log('select all tasks (RLS: should only show mine)', `${allTasks?.length} rows`, allErr)

  const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
    email: testEmail,
    password: testPassword,
  })
  log('signIn', signInData?.user?.id, signInErr)

  if (signInData?.user?.id) {
    const { data: crossTasks, error: crossErr } = await supabase
      .from('tasks')
      .select('*')
      .neq('user_id', signInData.user.id)
    log('RLS: try to read others tasks (should be 0)', `${crossTasks?.length} rows`, crossErr)
  }
}

console.log('\nSmoke test complete.')
