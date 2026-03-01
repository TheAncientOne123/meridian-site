import meridianData from '../data/meridian.json'

export interface RaceTalent {
  id: string
  name: string
  description: string
}

export interface Race {
  id: string
  name: string
  description: string
  movBase: number
  modifiers: Record<string, number>
  dadoAguante: string
  talentos: RaceTalent[]
}

export interface ClassTalent {
  id: string
  name: string
  description: string
}

export interface Class {
  id: string
  name: string
  description: string
  movBonus: number
  allowedRaces: string[]
  specialRules: string | null
  talentos: ClassTalent[]
}

export interface Faction {
  id: string
  name: string
  description: string
}

export interface Armor {
  id: string
  name: string
  defense: number
  movCost: number
}

export interface Weapon {
  id: string
  name: string
  damage: string
  cost: string
  shotsPerRound?: number
  range?: string
}

export interface LevelTableRow {
  level: number
  milestone: boolean
  guerrero: { atq: number; pod: number; ins: number }
  hechicero: { atq: number; pod: number; ins: number }
  cazarecompensas: { atq: number; pod: number; ins: number }
  bardo: { atq: number; pod: number; ins: number }
  ladron: { atq: number; pod: number; ins: number }
  aventurero: { atq: number; pod: number; ins: number }
}

export const meridian = meridianData as unknown as {
  intro: { title: string; paragraph1: string; paragraph2: string; system: string }
  attributeModifiers: { min: number; max: number; modifier: number }[]
  races: Race[]
  classes: Class[]
  hechiceroSpecialTalents: Record<string, ClassTalent[]>
  factions: Faction[]
  equipment: {
    armor: Armor[]
    weaponsMelee: Weapon[]
    weaponsRanged: Weapon[]
    items: string[]
  }
  movByRace: Record<string, number>
  instintos: { attr: string; examples: string }[]
  levelTable: LevelTableRow[]
  skillUses: { id: string; name: string; uses: string }[]
  conditionModifiers: Record<string, { DEF?: number; mov?: number; ATQ?: number; label: string }>
}

export const levelTable = meridian.levelTable
export const skillUses = meridian.skillUses
export const races = meridian.races
export const classes = meridian.classes
export const factions = meridian.factions
export const armor = meridian.equipment.armor
export const weaponsMelee = meridian.equipment.weaponsMelee
export const weaponsRanged = meridian.equipment.weaponsRanged
export const items = meridian.equipment.items

export function getHechiceroTalentsForRace(raceId: string): ClassTalent[] | undefined {
  return meridian.hechiceroSpecialTalents[raceId]
}

export function getRaceById(id: string): Race | undefined {
  return races.find((r) => r.id === id)
}

export function getClassById(id: string): Class | undefined {
  return classes.find((c) => c.id === id)
}

export function getFactionById(id: string): Faction | undefined {
  return factions.find((f) => f.id === id)
}

const CLASS_IDS: (keyof Omit<LevelTableRow, 'level' | 'milestone'>)[] = ['guerrero', 'hechicero', 'cazarecompensas', 'bardo', 'ladron', 'aventurero']

export function getLevelProgression(level: number, classId: string): { atq: number; pod: number; ins: number } | undefined {
  if (!CLASS_IDS.includes(classId as (typeof CLASS_IDS)[number])) return undefined
  const row = levelTable.find((r) => r.level === level)
  return row ? row[classId as keyof Omit<LevelTableRow, 'level' | 'milestone'>] : undefined
}

/** Equipment flattened for character creator: armor + weapons */
export const equipmentForCreator = [
  ...armor.map((a) => ({
    id: a.id,
    name: a.name,
    category: 'armor' as const,
    meta: { defense: a.defense, movCost: a.movCost },
  })),
  ...weaponsMelee.map((w) => ({
    id: w.id,
    name: w.name,
    category: 'weapon_melee' as const,
    meta: { damage: w.damage, cost: w.cost },
  })),
  ...weaponsRanged.map((w) => ({
    id: w.id,
    name: w.name,
    category: 'weapon_ranged' as const,
    meta: {
      damage: w.damage,
      cost: w.cost,
      shotsPerRound: w.shotsPerRound,
      range: w.range,
    },
  })),
]
