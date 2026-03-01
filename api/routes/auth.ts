import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../../db'
import { users } from '../../db/schema'
import { eq } from 'drizzle-orm'
import { verifyPassword, signToken, requireAuth } from '../lib/auth'

export const authRoutes = new Hono()

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
})

authRoutes.post('/login', async (c) => {
  try {
    const body = await c.req.json()
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return c.json({ error: 'Invalid input' }, 400)
    }
    const { email, password } = parsed.data

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1)
    const hash = user?.passwordHash ?? (user as { password_hash?: string })?.password_hash
    if (!user || !hash || !(await verifyPassword(password, hash))) {
      return c.json({ error: 'Credenciales inválidas' }, 401)
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role as 'dm' | 'player' })
    return c.json({
      token,
      user: { id: user.id, email: user.email, role: user.role, name: user.name },
    })
  } catch (err) {
    console.error('Login error:', err)
    return c.json({ error: 'Error al iniciar sesión' }, 500)
  }
})

authRoutes.get('/me', async (c) => {
  const payload = await requireAuth(c)
  if (!payload) return c.json({ error: 'Unauthorized' }, 401)

  const [user] = await db
    .select({ id: users.id, email: users.email, role: users.role, name: users.name })
    .from(users)
    .where(eq(users.id, payload.userId))
    .limit(1)
  if (!user) return c.json({ error: 'User not found' }, 404)
  return c.json(user)
})
