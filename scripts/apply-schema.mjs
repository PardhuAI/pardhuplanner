import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import pg from 'pg'

const __dirname = dirname(fileURLToPath(import.meta.url))
const schemaPath = join(__dirname, '..', 'supabase', 'schema.sql')

const url = process.env.DATABASE_URL
if (!url) {
  console.error('Missing DATABASE_URL. Add it to .env.local')
  process.exit(1)
}

const sql = readFileSync(schemaPath, 'utf8')

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } })

console.log('Connecting to database...')
await client.connect()
console.log('Connected.\n')

console.log(`Applying schema (${sql.split('\n').length} lines, ${sql.split(';').length - 1} statements)...\n`)

try {
  await client.query(sql)
  console.log('\n✅ Schema applied successfully.')
} catch (err) {
  console.error('\n❌ Schema failed:', err.message)
  console.error('Detail:', err.detail || '(none)')
  process.exit(1)
}

console.log('\nVerifying tables exist...')
const { rows } = await client.query(`
  select table_name
  from information_schema.tables
  where table_schema = 'public'
  order by table_name
`)

const expected = [
  'achievements', 'focus_sessions', 'goals', 'habit_logs', 'habits',
  'journal_entries', 'mits', 'profiles', 'projects', 'tasks',
  'tags', 'templates', 'time_entries', 'weekly_reviews',
]
const found = rows.map((r) => r.table_name)
const missing = expected.filter((t) => !found.includes(t))

console.log(`Found ${found.length} tables:`, found.join(', '))
if (missing.length) {
  console.log('\n⚠️  Missing tables:', missing.join(', '))
  process.exit(1)
}

console.log('\n✅ All expected tables present.')

console.log('\nVerifying RLS is enabled...')
const { rows: rlsRows } = await client.query(`
  select tablename, rowsecurity
  from pg_tables
  where schemaname = 'public' and rowsecurity = true
  order by tablename
`)
console.log(`RLS enabled on ${rlsRows.length} tables.`)
if (rlsRows.length < expected.length) {
  console.log('⚠️  RLS missing on some tables:')
  const rlsOn = new Set(rlsRows.map((r) => r.tablename))
  expected.filter((t) => !rlsOn.has(t)).forEach((t) => console.log('   -', t))
}

console.log('\nVerifying realtime publication...')
const { rows: pubRows } = await client.query(`
  select tablename
  from pg_publication_tables
  where pubname = 'supabase_realtime'
  order by tablename
`)
console.log(`Realtime enabled on ${pubRows.length} tables.`)

await client.end()
console.log('\n🎉 Database fully provisioned. Ready to npm run dev.')
