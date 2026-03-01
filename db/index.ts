import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'

const connectionString = process.env.DATABASE_URL ?? 'postgresql://meridyan:meridyan@localhost:5432/meridyan'

export const sql = postgres(connectionString)
export const db = drizzle(sql)
