import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../../db'
import { rolls, campaignMembers } from '../../db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { requireAuth } from '../lib/auth'

export const rollRoutes = new Hono()

rollRoutes.use('*', async (c, next) => {
  const payload = await requireAuth(c)
  if (!payload) return c.json({ error: 'Unauthorized' }, 401)
  c.set('user', payload)
  await next()
})

function rollDice(sides: number): number {
  return Math.floor(Math.random() * sides) + 1
}

function rollNdM(n: number, m: number): number[] {
  const results: number[] = []
  for (let i = 0; i < n; i++) results.push(rollDice(m))
  return results
}

const rollSchema = z.object({
  campaignId: z.string().uuid(),
  type: z.enum(['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100', '2d20', '3d6', 'custom']),
  modifier: z.number().optional(),
  mode: z.enum(['normal', 'ventaja', 'desventaja', 'rol_enfatizado']).optional(),
  characterId: z.string().uuid().optional().nullable(),
  sessionId: z.string().uuid().optional().nullable(),
  context: z.enum(['exploration', 'combat', 'other']).optional(),
  targetId: z.string().uuid().optional().nullable(),
  manualResult: z.number().optional(),
})

rollRoutes.post('/', async (c) => {
  const { userId } = c.get('user')
  const body = await c.req.json()
  const parsed = rollSchema.safeParse(body)
  if (!parsed.success) return c.json({ error: 'Invalid input' }, 400)

  const { campaignId, type, modifier = 0, mode = 'normal', characterId, sessionId, context = 'other', targetId, manualResult } = parsed.data

  const [member] = await db
    .select()
    .from(campaignMembers)
    .where(and(eq(campaignMembers.campaignId, campaignId), eq(campaignMembers.userId, userId)))
    .limit(1)
  if (!member) return c.json({ error: 'Not in campaign' }, 403)

  let result: number
  let natural: number | undefined
  let rollValues: number[] | undefined

  if (manualResult !== undefined) {
    result = manualResult + modifier
    natural = manualResult
  } else {
    let baseNatural: number
    let baseRolls: number[]

    if (type === 'd20' && (mode === 'ventaja' || mode === 'desventaja' || mode === 'rol_enfatizado')) {
      const [a, b] = rollNdM(2, 20)
      baseRolls = [a, b]
      if (mode === 'ventaja') baseNatural = Math.max(a, b)
      else if (mode === 'desventaja') baseNatural = Math.min(a, b)
      else {
        const distA = Math.abs(a - 10)
        const distB = Math.abs(b - 10)
        baseNatural = distA >= distB ? a : b
      }
    } else {
      switch (type) {
        case 'd4':
        case 'd6':
        case 'd8':
        case 'd10':
        case 'd12':
        case 'd20':
        case 'd100': {
          const sides = parseInt(type.slice(1), 10)
          baseNatural = rollDice(sides)
          baseRolls = [baseNatural]
          break
        }
        case '2d20': {
          const [a, b] = rollNdM(2, 20)
          baseRolls = [a, b]
          baseNatural = Math.max(a, b)
          break
        }
        case '3d6': {
          baseRolls = rollNdM(3, 6)
          baseNatural = baseRolls.reduce((s, v) => s + v, 0)
          break
        }
        default:
          baseNatural = rollDice(20)
          baseRolls = [baseNatural]
      }
    }

    natural = baseNatural
    rollValues = baseRolls
    result = natural + modifier
  }

  const [roll] = await db
    .insert(rolls)
    .values({
      campaignId,
      userId,
      characterId: characterId ?? null,
      sessionId: sessionId ?? null,
      context,
      targetId: targetId ?? null,
      rollData: {
        type,
        modifier,
        result,
        natural,
        rolls: rollValues,
        mode: mode !== 'normal' ? mode : undefined,
      },
    })
    .returning()
  return c.json(roll)
})

rollRoutes.get('/campaign/:campaignId', async (c) => {
  const { userId } = c.get('user')
  const campaignId = c.req.param('campaignId')
  const userFilter = c.req.query('userId')
  const contextFilter = c.req.query('context')
  const limit = Math.min(Number(c.req.query('limit')) || 50, 100)

  const [member] = await db
    .select()
    .from(campaignMembers)
    .where(and(eq(campaignMembers.campaignId, campaignId), eq(campaignMembers.userId, userId)))
    .limit(1)
  if (!member) return c.json({ error: 'Not in campaign' }, 403)

  const list = await db
    .select()
    .from(rolls)
    .where(eq(rolls.campaignId, campaignId))
    .orderBy(desc(rolls.createdAt))
    .limit(limit)
  let filtered = list
  if (userFilter) filtered = filtered.filter((r) => r.userId === userFilter)
  if (contextFilter) filtered = filtered.filter((r) => r.context === contextFilter)
  return c.json(filtered)
})

rollRoutes.post('/:id/invalidate', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')

  const [roll] = await db.select().from(rolls).where(eq(rolls.id, id)).limit(1)
  if (!roll) return c.json({ error: 'Not found' }, 404)

  const [member] = await db
    .select()
    .from(campaignMembers)
    .where(and(eq(campaignMembers.campaignId, roll.campaignId), eq(campaignMembers.userId, userId)))
    .limit(1)
  if (!member) return c.json({ error: 'Forbidden' }, 403)

  const [updated] = await db
    .update(rolls)
    .set({ status: 'invalidated' })
    .where(eq(rolls.id, id))
    .returning()
  return c.json(updated)
})
