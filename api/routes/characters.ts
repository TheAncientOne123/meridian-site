import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../../db'
import { characters, campaigns, campaignMembers } from '../../db/schema'
import { eq, and } from 'drizzle-orm'
import { requireAuth } from '../lib/auth'
import type { MeridyanSheet } from '../../db/schema'

export const characterRoutes = new Hono()

characterRoutes.use('*', async (c, next) => {
  const payload = await requireAuth(c)
  if (!payload) return c.json({ error: 'Unauthorized' }, 401)
  c.set('user', payload)
  await next()
})

const sheetSchema = z.object({
  name: z.string().optional(),
  level: z.number().optional(),
  xp: z.number().optional(),
  raceId: z.string().optional(),
  classId: z.string().optional(),
  factionId: z.string().optional(),
  background: z.string().optional(),
  attributes: z
    .object({
      FUE: z.number(),
      DES: z.number(),
      CON: z.number(),
      INT: z.number(),
      SAB: z.number(),
      CAR: z.number(),
    })
    .optional(),
  skills: z
    .object({
      alerta: z.number(),
      comunicacion: z.number(),
      manipulacion: z.number(),
      subterfugio: z.number(),
      supervivencia: z.number(),
      erudicion: z.number().optional(),
    })
    .optional(),
  combat: z
    .object({
      pv: z.number(),
      pvMax: z.number(),
      atq: z.number(),
      def: z.number(),
      mov: z.number(),
      mana: z.number().optional(),
    })
    .optional(),
  talents: z
    .object({
      race: z.array(z.string()),
      class: z.union([z.string(), z.array(z.string())]),
    })
    .optional(),
  inventory: z.array(z.string()).optional(),
  weapons: z.array(z.string()).optional(),
  notes: z.string().optional(),
})

const defaultSheet: MeridyanSheet = {
  attributes: { FUE: 10, DES: 10, CON: 10, INT: 10, SAB: 10, CAR: 10 },
  skills: { alerta: 0, comunicacion: 0, manipulacion: 0, subterfugio: 0, supervivencia: 0, erudicion: 0 },
  combat: { pv: 10, pvMax: 10, atq: 0, def: 0, mov: 6 },
  inventory: [],
  weapons: [],
}

characterRoutes.get('/campaign/:campaignId', async (c) => {
  const { userId } = c.get('user')
  const campaignId = c.req.param('campaignId')

  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId)).limit(1)
  if (!campaign) return c.json({ error: 'Campaign not found' }, 404)

  const isDm = campaign.dmUserId === userId
  const [member] = await db
    .select()
    .from(campaignMembers)
    .where(and(eq(campaignMembers.campaignId, campaignId), eq(campaignMembers.userId, userId)))
    .limit(1)
  if (!isDm && !member) return c.json({ error: 'Not in campaign' }, 403)

  const list = await db
    .select()
    .from(characters)
    .where(eq(characters.campaignId, campaignId))
  const filtered = isDm ? list : list.filter((ch) => ch.userId === userId)
  return c.json(filtered)
})

characterRoutes.post('/campaign/:campaignId', async (c) => {
  const { userId } = c.get('user')
  const campaignId = c.req.param('campaignId')

  const [member] = await db
    .select()
    .from(campaignMembers)
    .where(and(eq(campaignMembers.campaignId, campaignId), eq(campaignMembers.userId, userId)))
    .limit(1)
  if (!member) return c.json({ error: 'Not in campaign' }, 403)

  const body = await c.req.json().catch(() => ({}))
  const sheet = sheetSchema.parse({ ...defaultSheet, ...body.sheet }) as MeridyanSheet

  const [char] = await db
    .insert(characters)
    .values({ campaignId, userId, sheet })
    .returning()
  return c.json(char)
})

characterRoutes.get('/:id', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')

  const [char] = await db.select().from(characters).where(eq(characters.id, id)).limit(1)
  if (!char) return c.json({ error: 'Not found' }, 404)

  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, char.campaignId)).limit(1)
  const isDm = campaign?.dmUserId === userId
  const isOwner = char.userId === userId
  if (!isDm && !isOwner) return c.json({ error: 'Forbidden' }, 403)

  return c.json(char)
})

characterRoutes.patch('/:id', async (c) => {
  const { userId } = c.get('user')
  const id = c.req.param('id')

  const [char] = await db.select().from(characters).where(eq(characters.id, id)).limit(1)
  if (!char) return c.json({ error: 'Not found' }, 404)

  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, char.campaignId)).limit(1)
  const isDm = campaign?.dmUserId === userId
  const isOwner = char.userId === userId
  if (!isDm && !isOwner) return c.json({ error: 'Forbidden' }, 403)

  const body = await c.req.json()
  const sheetUpdate = sheetSchema.partial().safeParse(body.sheet)
  const mergedSheet = sheetUpdate.success
    ? { ...char.sheet, ...sheetUpdate.data } as MeridyanSheet
    : char.sheet

  const auditFields = ['combat', 'inventory', 'xp', 'level']
  const needsAudit = auditFields.some((f) => body.sheet && f in body.sheet)
  const auditVersion = needsAudit ? (char.auditVersion ?? 0) + 1 : char.auditVersion

  const [updated] = await db
    .update(characters)
    .set({ sheet: mergedSheet, auditVersion, updatedAt: new Date() })
    .where(eq(characters.id, id))
    .returning()
  return c.json(updated)
})
