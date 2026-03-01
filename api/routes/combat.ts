import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../../db'
import {
  combats,
  combatParticipants,
  combatEvents,
  campaigns,
  campaignMembers,
  characters,
} from '../../db/schema'
import { eq, and, asc, isNull } from 'drizzle-orm'
import { requireAuth } from '../lib/auth'

export const combatRoutes = new Hono()

combatRoutes.use('*', async (c, next) => {
  const payload = await requireAuth(c)
  if (!payload) return c.json({ error: 'Unauthorized' }, 401)
  c.set('user', payload)
  await next()
})

async function canAccessCombat(userId: string, campaignId: string): Promise<boolean> {
  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId)).limit(1)
  if (campaign?.dmUserId === userId) return true
  const [member] = await db
    .select()
    .from(campaignMembers)
    .where(and(eq(campaignMembers.campaignId, campaignId), eq(campaignMembers.userId, userId)))
    .limit(1)
  return !!member
}

const participantSchema = z.object({
  characterId: z.string().uuid().optional().nullable(),
  entityId: z.string().uuid().optional().nullable(),
  name: z.string().min(1),
  type: z.enum(['player', 'npc', 'enemy', 'ally']),
  statblock: z.object({
    pv: z.number(),
    pvMax: z.number(),
    atq: z.number(),
    def: z.number(),
    initiative: z.number(),
    mov: z.number().optional(),
    states: z.array(z.string()).optional(),
    notes: z.string().optional(),
  }),
})

const createCombatSchema = z.object({
  campaignId: z.string().uuid(),
  sessionId: z.string().uuid().optional().nullable(),
  participants: z.array(participantSchema).optional(),
})

combatRoutes.post('/', async (c) => {
  const { userId } = c.get('user')
  const body = await c.req.json()
  const parsed = createCombatSchema.safeParse(body)
  if (!parsed.success) return c.json({ error: 'Invalid input' }, 400)

  const { campaignId, sessionId, participants = [] } = parsed.data
  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId)).limit(1)
  if (!campaign || campaign.dmUserId !== userId) return c.json({ error: 'DM only' }, 403)

  const [combat] = await db
    .insert(combats)
    .values({ campaignId, sessionId: sessionId ?? null })
    .returning()

  const sorted = [...participants].sort((a, b) => b.statblock.initiative - a.statblock.initiative)
  for (let i = 0; i < sorted.length; i++) {
    const p = sorted[i]
    await db.insert(combatParticipants).values({
      combatId: combat.id,
      characterId: p.characterId ?? null,
      entityId: p.entityId ?? null,
      name: p.name,
      type: p.type,
      statblock: { ...p.statblock, states: p.statblock.states ?? [] },
      orderIndex: i,
    })
  }

  const full = await db
    .select()
    .from(combatParticipants)
    .where(eq(combatParticipants.combatId, combat.id))
    .orderBy(asc(combatParticipants.orderIndex))
  return c.json({ ...combat, participants: full })
})

combatRoutes.get('/:id', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')

  const [combat] = await db.select().from(combats).where(eq(combats.id, id)).limit(1)
  if (!combat || !(await canAccessCombat(userId, combat.campaignId))) {
    return c.json({ error: 'Not found' }, 404)
  }

  const participants = await db
    .select()
    .from(combatParticipants)
    .where(eq(combatParticipants.combatId, id))
    .orderBy(asc(combatParticipants.orderIndex))

  const events = await db
    .select()
    .from(combatEvents)
    .where(and(eq(combatEvents.combatId, id), isNull(combatEvents.undoneAt)))
  return c.json({ ...combat, participants, events })
})

combatRoutes.post('/:id/next', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')
  const [combat] = await db.select().from(combats).where(eq(combats.id, id)).limit(1)
  if (!combat || combat.status !== 'active' || !(await canAccessCombat(userId, combat.campaignId))) {
    return c.json({ error: 'Not found' }, 404)
  }
  // Turn advancement is handled client-side; this endpoint can trigger event
  return c.json({ ok: true })
})

const applyDamageSchema = z.object({
  participantId: z.string().uuid(),
  amount: z.number(),
  eventType: z.enum(['damage', 'heal']),
})

const updateParticipantSchema = z.object({
  statblock: z.object({
    pv: z.number().optional(),
    pvMax: z.number().optional(),
    atq: z.number().optional(),
    def: z.number().optional(),
    initiative: z.number().optional(),
    mov: z.number().optional(),
    states: z.array(z.string()).optional(),
    notes: z.string().optional(),
  }).partial(),
})

combatRoutes.post('/:id/participants', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')
  const body = await c.req.json()
  const parsed = participantSchema.safeParse(body)
  if (!parsed.success) return c.json({ error: 'Invalid input' }, 400)

  const [combat] = await db.select().from(combats).where(eq(combats.id, id)).limit(1)
  if (!combat || combat.status !== 'active' || !(await canAccessCombat(userId, combat.campaignId))) {
    return c.json({ error: 'Not found' }, 404)
  }

  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, combat.campaignId)).limit(1)
  if (!campaign || campaign.dmUserId !== userId) return c.json({ error: 'DM only' }, 403)

  const existing = await db
    .select({ orderIndex: combatParticipants.orderIndex })
    .from(combatParticipants)
    .where(eq(combatParticipants.combatId, id))
  const orderIndex = existing.length > 0
    ? Math.max(...existing.map((p) => p.orderIndex)) + 1
    : 0

  const [participant] = await db
    .insert(combatParticipants)
    .values({
      combatId: id,
      characterId: parsed.data.characterId ?? null,
      entityId: parsed.data.entityId ?? null,
      name: parsed.data.name,
      type: parsed.data.type,
      statblock: { ...parsed.data.statblock, states: parsed.data.statblock.states ?? [] },
      orderIndex,
    })
    .returning()
  return c.json(participant)
})

combatRoutes.patch('/:id/participants/:participantId', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')
  const participantId = c.req.param('participantId')
  const body = await c.req.json()
  const parsed = updateParticipantSchema.safeParse(body)
  if (!parsed.success) return c.json({ error: 'Invalid input' }, 400)

  const [combat] = await db.select().from(combats).where(eq(combats.id, id)).limit(1)
  if (!combat || combat.status !== 'active' || !(await canAccessCombat(userId, combat.campaignId))) {
    return c.json({ error: 'Not found' }, 404)
  }

  const [participant] = await db
    .select()
    .from(combatParticipants)
    .where(and(
      eq(combatParticipants.id, participantId),
      eq(combatParticipants.combatId, id)
    ))
    .limit(1)
  if (!participant) return c.json({ error: 'Participant not found' }, 404)

  const sb = participant.statblock as Record<string, unknown>
  const updated = { ...sb, ...parsed.data.statblock }

  const [out] = await db
    .update(combatParticipants)
    .set({ statblock: updated as typeof participant.statblock })
    .where(eq(combatParticipants.id, participantId))
    .returning()
  return c.json(out)
})

combatRoutes.post('/:id/apply', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')
  const body = await c.req.json()
  const parsed = applyDamageSchema.safeParse(body)
  if (!parsed.success) return c.json({ error: 'Invalid input' }, 400)

  const [combat] = await db.select().from(combats).where(eq(combats.id, id)).limit(1)
  if (!combat || combat.status !== 'active' || !(await canAccessCombat(userId, combat.campaignId))) {
    return c.json({ error: 'Not found' }, 404)
  }

  const [participant] = await db
    .select()
    .from(combatParticipants)
    .where(and(eq(combatParticipants.id, parsed.data.participantId), eq(combatParticipants.combatId, id)))
    .limit(1)
  if (!participant) return c.json({ error: 'Participant not found' }, 404)

  const sb = participant.statblock as { pv: number; pvMax: number }
  let newPv = sb.pv
  if (parsed.data.eventType === 'damage') {
    newPv = Math.max(0, sb.pv - parsed.data.amount)
  } else {
    newPv = Math.min(sb.pvMax, sb.pv + parsed.data.amount)
  }

  await db
    .update(combatParticipants)
    .set({
      statblock: { ...participant.statblock, pv: newPv } as typeof participant.statblock,
    })
    .where(eq(combatParticipants.id, participant.id))

  await db.insert(combatEvents).values({
    combatId: id,
    actorParticipantId: null,
    targetParticipantId: participant.id,
    eventType: parsed.data.eventType,
    payload: { amount: parsed.data.amount, pvBefore: sb.pv, pvAfter: newPv },
  })

  const [updated] = await db
    .select()
    .from(combatParticipants)
    .where(eq(combatParticipants.id, participant.id))
    .limit(1)
  return c.json(updated)
})

combatRoutes.post('/:id/event', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')
  const body = await c.req.json()
  const schema = z.object({
    actorParticipantId: z.string().uuid().optional().nullable(),
    targetParticipantId: z.string().uuid().optional().nullable(),
    eventType: z.enum(['attack', 'damage', 'heal', 'condition', 'move', 'narrative']),
    payload: z.record(z.unknown()),
  })
  const parsed = schema.safeParse(body)
  if (!parsed.success) return c.json({ error: 'Invalid input' }, 400)

  const [combat] = await db.select().from(combats).where(eq(combats.id, id)).limit(1)
  if (!combat || combat.status !== 'active' || !(await canAccessCombat(userId, combat.campaignId))) {
    return c.json({ error: 'Not found' }, 404)
  }

  const [event] = await db
    .insert(combatEvents)
    .values({
      combatId: id,
      actorParticipantId: parsed.data.actorParticipantId ?? null,
      targetParticipantId: parsed.data.targetParticipantId ?? null,
      eventType: parsed.data.eventType,
      payload: parsed.data.payload,
    })
    .returning()
  return c.json(event)
})

combatRoutes.post('/:id/undo', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')

  const [combat] = await db.select().from(combats).where(eq(combats.id, id)).limit(1)
  if (!combat || combat.status !== 'active' || !(await canAccessCombat(userId, combat.campaignId))) {
    return c.json({ error: 'Not found' }, 404)
  }

  const events = await db
    .select()
    .from(combatEvents)
    .where(and(eq(combatEvents.combatId, id), eq(combatEvents.undoneAt, null as unknown as Date)))
  const last = events[events.length - 1]
  if (!last) return c.json({ error: 'No event to undo' }, 400)

  if (last.eventType === 'damage' || last.eventType === 'heal') {
    const payload = last.payload as { pvBefore?: number }
    if (last.targetParticipantId && payload.pvBefore !== undefined) {
      const [target] = await db
        .select()
        .from(combatParticipants)
        .where(eq(combatParticipants.id, last.targetParticipantId!))
        .limit(1)
      if (target) {
        const sb = target.statblock as { pv: number; pvMax: number }
        await db
          .update(combatParticipants)
          .set({ statblock: { ...target.statblock, pv: payload.pvBefore } as typeof target.statblock })
          .where(eq(combatParticipants.id, target.id))
      }
    }
  }

  await db
    .update(combatEvents)
    .set({ undoneAt: new Date(), undoneBy: userId })
    .where(eq(combatEvents.id, last.id))

  return c.json({ ok: true, undoneEventId: last.id })
})

combatRoutes.post('/:id/end', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')
  const body = await c.req.json().catch(() => ({}))
  const summary = body.summary ?? {}

  const [combat] = await db.select().from(combats).where(eq(combats.id, id)).limit(1)
  if (!combat) return c.json({ error: 'Not found' }, 404)
  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, combat.campaignId)).limit(1)
  if (!campaign || campaign.dmUserId !== userId) return c.json({ error: 'DM only' }, 403)

  const [updated] = await db
    .update(combats)
    .set({ status: 'ended', summary, updatedAt: new Date() })
    .where(eq(combats.id, id))
    .returning()
  return c.json(updated)
})

combatRoutes.get('/campaign/:campaignId', async (c) => {
  const { userId } = c.get('user')
  const campaignId = c.req.param('campaignId')
  if (!(await canAccessCombat(userId, campaignId))) return c.json({ error: 'Forbidden' }, 403)

  const list = await db
    .select()
    .from(combats)
    .where(eq(combats.campaignId, campaignId))
  return c.json(list)
})
