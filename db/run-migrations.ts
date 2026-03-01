import postgres from 'postgres'
import { readFileSync, readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

const connectionString = process.env.DATABASE_URL ?? 'postgresql://meridyan:meridyan@localhost:5432/meridyan'
const sql = postgres(connectionString)

async function run() {
  console.log('Running migrations...')
  const files = readdirSync(join(__dirname, 'migrations'))
    .filter((f) => f.endsWith('.sql'))
    .sort()
  for (const f of files) {
    const path = join(__dirname, 'migrations', f)
    console.log('  ' + f)
    await sql.unsafe(readFileSync(path, 'utf-8'))
  }
  console.log('Done.')
  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
