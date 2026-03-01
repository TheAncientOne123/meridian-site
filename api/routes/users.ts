import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../../db'
import { users, campaigns, campaignMembers } from '../../db/schema'
import { eq, and, inArray } from 'drizzle-orm'
import { hashPassword, requireAuth } from '../lib/auth'

export const userRoutes = new Hono()

userRoutes.use('*', async (c, next) => {
  const payload = await requireAuth(c)
  if (!payload) return c.json({ error: 'No autorizado' }, 401)
  if (payload.role !== 'dm') return c.json({ error: 'Solo el DM puede crear jugadores' }, 403)
  c.set('user', payload)
  await next()
})

userRoutes.get('/', async (c) => {
  const { userId } = c.get('user')
  const dmCampaigns = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(eq(campaigns.dmUserId, userId))
  const campaignIds = dmCampaigns.map((r) => r.id)
  if (campaignIds.length === 0) return c.json([])

  const memberUserIds = await db
    .selectDistinct({ userId: campaignMembers.userId })
    .from(campaignMembers)
    .where(inArray(campaignMembers.campaignId, campaignIds))
  const ids = memberUserIds.map((m) => m.userId)

  if (ids.length === 0) return c.json([])
  const playerList = await db
    .select({ id: users.id, email: users.email, name: users.name, updatedAt: users.updatedAt })
    .from(users)
    .where(and(inArray(users.id, ids), eq(users.role, 'player')))
  return c.json(playerList)
})

const createSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().optional(),
})

userRoutes.post('/', async (c) => {
  const body = await c.req.json()
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: 'Email y contraseña (mín. 6 caracteres) son obligatorios' }, 400)
  }
  const { email, password, name } = parsed.data

  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1)
  if (existing) {
    return c.json({ error: 'Ya existe un usuario con ese email' }, 409)
  }

  const passwordHash = await hashPassword(password)
  const [user] = await db
    .insert(users)
    .values({ email, passwordHash, role: 'player', name: name ?? null })
    .returning({ id: users.id, email: users.email, name: users.name })

  return c.json({
    id: user.id,
    email: user.email,
    name: user.name,
    message: 'Jugador creado. Comparte el email y contraseña con el jugador.',
  })
})
