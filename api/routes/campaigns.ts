import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../../db'
import {
  campaigns,
  campaignMembers,
  users,
  combats,
  sessions,
  rolls,
} from '../../db/schema'
import { eq, and, inArray, sql, desc } from 'drizzle-orm'
import { requireAuth } from '../lib/auth'
import { nanoid } from 'nanoid'

export const campaignRoutes = new Hono()

campaignRoutes.use('*', async (c, next) => {
  const payload = await requireAuth(c)
  if (!payload) return c.json({ error: 'Unauthorized' }, 401)
  c.set('user', payload)
  await next()
})

const createSchema = z.object({ name: z.string().min(1) })
const joinSchema = z.object({ inviteCode: z.string().min(1) })

campaignRoutes.get('/', async (c) => {
  const { userId, role } = c.get('user')
  if (role === 'dm') {
    const list = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.dmUserId, userId))

    const enriched = await Promise.all(
      list.map(async (campaign) => {
        const [memberCount] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(campaignMembers)
          .where(eq(campaignMembers.campaignId, campaign.id))

        const [sessionCount] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(sessions)
          .where(eq(sessions.campaignId, campaign.id))

        const [activeCombat] = await db
          .select({ id: combats.id })
          .from(combats)
          .where(and(eq(combats.campaignId, campaign.id), eq(combats.status, 'active')))
          .limit(1)

        const [lastSession] = await db
          .select({ updatedAt: sessions.updatedAt })
          .from(sessions)
          .where(eq(sessions.campaignId, campaign.id))
          .orderBy(desc(sessions.updatedAt))
          .limit(1)

        const [lastRoll] = await db
          .select({ createdAt: rolls.createdAt })
          .from(rolls)
          .where(eq(rolls.campaignId, campaign.id))
          .orderBy(desc(rolls.createdAt))
          .limit(1)

        const [lastCombat] = await db
          .select({ updatedAt: combats.updatedAt })
          .from(combats)
          .where(eq(combats.campaignId, campaign.id))
          .orderBy(desc(combats.updatedAt))
          .limit(1)

        const dates: Date[] = [campaign.updatedAt]
        if (lastSession?.updatedAt) dates.push(lastSession.updatedAt)
        if (lastRoll?.createdAt) dates.push(lastRoll.createdAt)
        if (lastCombat?.updatedAt) dates.push(lastCombat.updatedAt)
        const lastActivityAt = dates.reduce((a, b) => (a > b ? a : b))

        return {
          ...campaign,
          playerCount: memberCount?.count ?? 0,
          sessionCount: sessionCount?.count ?? 0,
          lastActivityAt: lastActivityAt.toISOString(),
          activeCombatId: activeCombat?.id ?? null,
        }
      })
    )
    return c.json(enriched)
  }
  const list = await db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      dmUserId: campaigns.dmUserId,
    })
    .from(campaignMembers)
    .innerJoin(campaigns, eq(campaignMembers.campaignId, campaigns.id))
    .where(eq(campaignMembers.userId, userId))
  return c.json(list)
})

campaignRoutes.post('/', async (c) => {
  const { userId, role } = c.get('user')
  if (role !== 'dm') return c.json({ error: 'DM only' }, 403)
  const body = await c.req.json()
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) return c.json({ error: 'Invalid input' }, 400)

  const [campaign] = await db
    .insert(campaigns)
    .values({
      dmUserId: userId,
      name: parsed.data.name,
      inviteCode: nanoid(8),
    })
    .returning()
  return c.json(campaign)
})

campaignRoutes.get('/:id', async (c) => {
  const { userId, role } = c.get('user')
  const id = c.req.param('id')
  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, id)).limit(1)
  if (!campaign) return c.json({ error: 'Not found' }, 404)

  const isDm = campaign.dmUserId === userId
  const [member] = await db
    .select()
    .from(campaignMembers)
    .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, userId)))
    .limit(1)

  if (!isDm && !member) return c.json({ error: 'Access denied' }, 403)
  return c.json(campaign)
})

campaignRoutes.patch('/:id', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')
  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, id)).limit(1)
  if (!campaign || campaign.dmUserId !== userId) return c.json({ error: 'Forbidden' }, 403)

  const body = await c.req.json().catch(() => ({}))
  const [updated] = await db
    .update(campaigns)
    .set({
      name: body.name ?? campaign.name,
      settings: body.settings ?? campaign.settings,
      updatedAt: new Date(),
    })
    .where(eq(campaigns.id, id))
    .returning()
  return c.json(updated)
})

campaignRoutes.get('/activity', async (c) => {
  const { userId, role } = c.get('user')
  if (role !== 'dm') return c.json({ error: 'DM only' }, 403)

  const dmCampaigns = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(eq(campaigns.dmUserId, userId))
  const campaignIds = dmCampaigns.map((c) => c.id)
  if (campaignIds.length === 0) return c.json({ rolls: [], combats: [] })

  const recentRolls = await db
    .select({
      id: rolls.id,
      campaignId: rolls.campaignId,
      createdAt: rolls.createdAt,
      context: rolls.context,
      rollData: rolls.rollData,
    })
    .from(rolls)
    .where(inArray(rolls.campaignId, campaignIds))
    .orderBy(desc(rolls.createdAt))
    .limit(10)

  const recentCombats = await db
    .select({
      id: combats.id,
      campaignId: combats.campaignId,
      status: combats.status,
      createdAt: combats.createdAt,
      updatedAt: combats.updatedAt,
    })
    .from(combats)
    .where(inArray(combats.campaignId, campaignIds))
    .orderBy(desc(combats.updatedAt))
    .limit(5)

  const campaignNames = Object.fromEntries(
    (await db.select({ id: campaigns.id, name: campaigns.name }).from(campaigns).where(inArray(campaigns.id, campaignIds))).map((r) => [r.id, r.name])
  )

  return c.json({
    rolls: recentRolls.map((r) => ({ ...r, campaignName: campaignNames[r.campaignId] })),
    combats: recentCombats.map((cb) => ({ ...cb, campaignName: campaignNames[cb.campaignId] })),
  })
})

campaignRoutes.post('/join', async (c) => {
  const { userId } = c.get('user')
  const body = await c.req.json()
  const parsed = joinSchema.safeParse(body)
  if (!parsed.success) return c.json({ error: 'Invalid invite code' }, 400)

  const [campaign] = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.inviteCode, parsed.data.inviteCode))
    .limit(1)
  if (!campaign) return c.json({ error: 'Invalid invite code' }, 404)

  await db
    .insert(campaignMembers)
    .values({ campaignId: campaign.id, userId })
    .onConflictDoNothing({ target: [campaignMembers.campaignId, campaignMembers.userId] })
  return c.json({ success: true, campaignId: campaign.id })
})

campaignRoutes.get('/:id/sessions', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')
  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, id)).limit(1)
  if (!campaign) return c.json({ error: 'Not found' }, 404)

  const isDm = campaign.dmUserId === userId
  const [member] = await db
    .select()
    .from(campaignMembers)
    .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, userId)))
    .limit(1)
  if (!isDm && !member) return c.json({ error: 'Access denied' }, 403)

  const list = await db
    .select()
    .from(sessions)
    .where(eq(sessions.campaignId, id))
    .orderBy(desc(sessions.updatedAt))
  return c.json(list)
})

campaignRoutes.get('/:id/members', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')
  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, id)).limit(1)
  if (!campaign) return c.json({ error: 'Not found' }, 404)
  const isDm = campaign.dmUserId === userId
  const [member] = await db
    .select()
    .from(campaignMembers)
    .where(and(eq(campaignMembers.campaignId, id), eq(campaignMembers.userId, userId)))
    .limit(1)
  if (!isDm && !member) return c.json({ error: 'Forbidden' }, 403)

  const members = await db
    .select({ userId: campaignMembers.userId, joinedAt: campaignMembers.joinedAt })
    .from(campaignMembers)
    .where(eq(campaignMembers.campaignId, id))
  const userIds = members.map((m) => m.userId)
  const userList =
    userIds.length > 0
      ? await db
          .select({ id: users.id, email: users.email, name: users.name })
          .from(users)
          .where(inArray(users.id, userIds))
      : []

  const result = members.map((m) => ({
    ...m,
    user: userList.find((u) => u.id === m.userId),
  }))
  return c.json(result)
})
