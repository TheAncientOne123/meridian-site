import {
  pgTable,
  text,
  timestamp,
  uuid,
  jsonb,
  integer,
  boolean,
  uniqueIndex,
  primaryKey,
} from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().$type<'dm' | 'player'>(),
  name: text('name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const campaigns = pgTable('campaigns', {
  id: uuid('id').primaryKey().defaultRandom(),
  dmUserId: uuid('dm_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  inviteCode: text('invite_code').unique(),
  settings: jsonb('settings').$type<Record<string, unknown>>().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const campaignMembers = pgTable(
  'campaign_members',
  {
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaigns.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.campaignId, t.userId] })]
)

export const entities = pgTable('entities', {
  id: uuid('id').primaryKey().defaultRandom(),
  dmUserId: uuid('dm_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: text('type')
    .notNull()
    .$type<'place' | 'npc' | 'enemy' | 'ally' | 'faction' | 'object' | 'rule' | 'note'>(),
  title: text('title').notNull(),
  content: jsonb('content').$type<Record<string, unknown>>().default({}),
  visibility: text('visibility').$type<'dm_only' | 'players'>().default('dm_only'),
  tags: jsonb('tags').$type<string[]>().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const entityRelations = pgTable('entity_relations', {
  id: uuid('id').primaryKey().defaultRandom(),
  fromEntityId: uuid('from_entity_id')
    .notNull()
    .references(() => entities.id, { onDelete: 'cascade' }),
  toEntityId: uuid('to_entity_id')
    .notNull()
    .references(() => entities.id, { onDelete: 'cascade' }),
  relationType: text('relation_type').notNull(),
})

export const mediaAssets = pgTable('media_assets', {
  id: uuid('id').primaryKey().defaultRandom(),
  entityId: uuid('entity_id')
    .notNull()
    .references(() => entities.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  meta: jsonb('meta').$type<Record<string, unknown>>().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const characters = pgTable('characters', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id')
    .notNull()
    .references(() => campaigns.id, { onDelete: 'cascade' }),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  sheet: jsonb('sheet').$type<MeridyanSheet>().notNull(),
  auditVersion: integer('audit_version').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export interface MeridyanSheet {
  name?: string
  level?: number
  xp?: number
  raceId?: string
  classId?: string
  factionId?: string
  background?: string
  attributes?: {
    FUE: number
    DES: number
    CON: number
    INT: number
    SAB: number
    CAR: number
  }
  skills?: {
    alerta: number
    comunicacion: number
    manipulacion: number
    subterfugio: number
    supervivencia: number
    erudicion: number
  }
  combat?: {
    pv: number
    pvMax: number
    atq: number
    def: number
    mov: number
    mana?: number
  }
  talents?: {
    race: string[]
    class: string | string[]
  }
  inventory?: string[]
  weapons?: string[]
  notes?: string
}

export const rolls = pgTable('rolls', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id')
    .notNull()
    .references(() => campaigns.id, { onDelete: 'cascade' }),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  characterId: uuid('character_id').references(() => characters.id, { onDelete: 'set null' }),
  sessionId: uuid('session_id'),
  context: text('context').$type<'exploration' | 'combat' | 'other'>().default('other'),
  rollData: jsonb('roll_data').$type<{
    type: string
    modifier?: number
    result: number
    natural?: number
    rolls?: number[]
  }>().notNull(),
  targetId: uuid('target_id'),
  status: text('status').$type<'valid' | 'invalidated'>().default('valid'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const combats = pgTable('combats', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id')
    .notNull()
    .references(() => campaigns.id, { onDelete: 'cascade' }),
  sessionId: uuid('session_id'),
  status: text('status')
    .$type<'active' | 'ended'>()
    .default('active')
    .notNull(),
  summary: jsonb('summary').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const combatParticipants = pgTable('combat_participants', {
  id: uuid('id').primaryKey().defaultRandom(),
  combatId: uuid('combat_id')
    .notNull()
    .references(() => combats.id, { onDelete: 'cascade' }),
  characterId: uuid('character_id').references(() => characters.id, { onDelete: 'set null' }),
  entityId: uuid('entity_id').references(() => entities.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  type: text('type').$type<'player' | 'npc' | 'enemy' | 'ally'>().notNull(),
  statblock: jsonb('statblock')
    .$type<{
      pv: number
      pvMax: number
      atq: number
      def: number
      initiative: number
      states?: string[]
      notes?: string
    }>()
    .notNull(),
  orderIndex: integer('order_index').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const combatEvents = pgTable('combat_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  combatId: uuid('combat_id')
    .notNull()
    .references(() => combats.id, { onDelete: 'cascade' }),
  actorParticipantId: uuid('actor_participant_id').references(() => combatParticipants.id, {
    onDelete: 'set null',
  }),
  targetParticipantId: uuid('target_participant_id').references(() => combatParticipants.id, {
    onDelete: 'set null',
  }),
  eventType: text('event_type')
    .$type<'attack' | 'damage' | 'heal' | 'condition' | 'move' | 'narrative'>()
    .notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  undoneAt: timestamp('undone_at'),
  undoneBy: uuid('undone_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const sessions = pgTable('sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id')
    .notNull()
    .references(() => campaigns.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  notesDm: text('notes_dm'),
  notesPublic: text('notes_public'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const referenceRaces = pgTable('reference_races', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  movBase: integer('mov_base').default(50),
  modifiers: jsonb('modifiers').$type<Record<string, number>>().default({}),
  talentos: jsonb('talentos').$type<{ id: string; name: string; description: string }[]>().default([]),
  dadoAguante: text('dado_aguante').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const referenceClasses = pgTable('reference_classes', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  movBonus: integer('mov_bonus').default(0),
  talentos: jsonb('talentos').$type<{ id: string; name: string; description: string }[]>().default([]),
  allowedRaces: jsonb('allowed_races').$type<string[]>().default([]),
  specialRules: text('special_rules'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const referenceEquipment = pgTable('reference_equipment', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').$type<'weapon_melee' | 'weapon_ranged' | 'armor' | 'item'>().default('item'),
  meta: jsonb('meta').$type<{
    defense?: number
    movCost?: number
    damage?: string
    cost?: string | number
    shotsPerRound?: number
    range?: string
  }>().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const referenceFactions = pgTable('reference_factions', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
