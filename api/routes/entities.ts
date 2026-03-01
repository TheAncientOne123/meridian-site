import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../../db'
import { entities, campaigns, campaignMembers } from '../../db/schema'
import { eq, and } from 'drizzle-orm'
import { requireAuth } from '../lib/auth'

export const entityRoutes = new Hono()

entityRoutes.use('*', async (c, next) => {
  const payload = await requireAuth(c)
  if (!payload) return c.json({ error: 'Unauthorized' }, 401)
  c.set('user', payload)
  await next()
})

const entityTypes = ['place', 'npc', 'enemy', 'ally', 'faction', 'object', 'rule', 'note'] as const

const createSchema = z.object({
  type: z.enum(entityTypes),
  title: z.string().min(1),
  content: z.record(z.unknown()).optional(),
  visibility: z.enum(['dm_only', 'players']).optional(),
  tags: z.array(z.string()).optional(),
})

entityRoutes.get('/', async (c) => {
  const { userId } = c.get('user')
  const type = c.req.query('type')
  const search = c.req.query('search')
  const campaignId = c.req.query('campaignId')

  let list = await db.select().from(entities).where(eq(entities.dmUserId, userId))

  if (type) list = list.filter((e) => e.type === type)
  if (search) {
    const q = search.toLowerCase()
    list = list.filter((e) => e.title.toLowerCase().includes(q))
  }

  if (campaignId) {
    const [member] = await db
      .select()
      .from(campaignMembers)
      .where(and(eq(campaignMembers.campaignId, campaignId), eq(campaignMembers.userId, userId)))
      .limit(1)
    if (member) {
      list = list.filter((e) => e.visibility === 'players' || e.dmUserId === userId)
    }
  }

  return c.json(list)
})

entityRoutes.post('/', async (c) => {
  const { userId } = c.get('user')
  const body = await c.req.json()
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) return c.json({ error: 'Invalid input' }, 400)

  const [entity] = await db
    .insert(entities)
    .values({
      dmUserId: userId,
      type: parsed.data.type,
      title: parsed.data.title,
      content: parsed.data.content ?? {},
      visibility: parsed.data.visibility ?? 'dm_only',
      tags: parsed.data.tags ?? [],
    })
    .returning()
  return c.json(entity)
})

entityRoutes.get('/:id', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')

  const [entity] = await db.select().from(entities).where(eq(entities.id, id)).limit(1)
  if (!entity) return c.json({ error: 'Not found' }, 404)
  if (entity.dmUserId !== userId && entity.visibility !== 'players') {
    return c.json({ error: 'Forbidden' }, 403)
  }
  return c.json(entity)
})

entityRoutes.patch('/:id', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')

  const [entity] = await db.select().from(entities).where(eq(entities.id, id)).limit(1)
  if (!entity || entity.dmUserId !== userId) return c.json({ error: 'Forbidden' }, 403)

  const body = await c.req.json()
  const [updated] = await db
    .update(entities)
    .set({
      title: body.title ?? entity.title,
      content: body.content ?? entity.content,
      visibility: body.visibility ?? entity.visibility,
      tags: body.tags ?? entity.tags,
      updatedAt: new Date(),
    })
    .where(eq(entities.id, id))
    .returning()
  return c.json(updated)
})

entityRoutes.delete('/:id', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')

  const [entity] = await db.select().from(entities).where(eq(entities.id, id)).limit(1)
  if (!entity || entity.dmUserId !== userId) return c.json({ error: 'Forbidden' }, 403)

  await db.delete(entities).where(eq(entities.id, id))
  return c.json({ success: true })
})
