import { attrModifier } from './utils'
import {
  getRaceById,
  getClassById,
  getLevelProgression,
  armor,
  type Race,
  type Class,
  type ClassTalent,
} from './meridian'
import { getHechiceroTalentsForRace, meridian } from './meridian'
import { TALENT_MODIFIERS, type ModifierKey } from '../data/talent-modifiers'

export type SourceType = 'base' | 'race' | 'class' | 'talent' | 'equipment' | 'level' | 'condition'

export interface StatSource {
  value: number
  source: string
  sourceType: SourceType
}

export interface StatBreakdown {
  total: number
  sources: StatSource[]
}

export interface StatBreakdowns {
  def: StatBreakdown
  mov: StatBreakdown
  pv: StatBreakdown
  atq: StatBreakdown
  mana: StatBreakdown | null
  skills: Record<string, StatBreakdown>
}

export interface SheetInput {
  raceId?: string
  classId?: string
  level?: number
  attributes?: Record<string, number>
  talents?: { race: string[]; class: string | string[] }
  armor?: string
  conditions?: Record<string, boolean>
}

function addSource(sources: StatSource[], value: number, source: string, sourceType: SourceType) {
  if (value !== 0) {
    sources.push({ value, source, sourceType })
  }
}

function getClassTalentsForSheet(
  sheet: SheetInput,
  cls: Class | undefined,
  raceId: string | undefined
): ClassTalent[] {
  if (!cls) return []
  const classTalentIds = Array.isArray(sheet.talents?.class)
    ? sheet.talents.class
    : sheet.talents?.class
      ? [sheet.talents.class]
      : []
  const isElfLadron = raceId === 'elfo' && sheet.classId === 'ladron'
  if (isElfLadron) {
    return cls.talentos
  }
  const hechiceroTalents = sheet.classId === 'hechicero' && raceId ? getHechiceroTalentsForRace(raceId) : undefined
  if (hechiceroTalents) {
    return hechiceroTalents.filter((t) => classTalentIds.includes(t.id))
  }
  return cls.talentos.filter((t) => classTalentIds.includes(t.id))
}

function sumTalentModifiers(
  talentIds: string[],
  key: ModifierKey,
  talentNames: Map<string, string>
): { total: number; sources: StatSource[] } {
  let total = 0
  const sources: StatSource[] = []
  for (const id of talentIds) {
    const mods = TALENT_MODIFIERS[id]
    const val = mods?.[key]
    if (val != null && val !== 0) {
      total += val
      const name = talentNames.get(id) ?? id
      addSource(sources, val, name, 'talent')
    }
  }
  return { total, sources }
}

function findArmorByName(name: string | undefined): { defense: number; movCost: number; name: string } | null {
  if (!name) return null
  const a = armor.find((x) => x.name === name)
  return a ? { defense: a.defense, movCost: a.movCost, name: a.name } : null
}

function buildTalentNameMap(race: Race | undefined, classTalents: ClassTalent[]): Map<string, string> {
  const map = new Map<string, string>()
  for (const t of race?.talentos ?? []) map.set(t.id, t.name)
  for (const t of classTalents) map.set(t.id, t.name)
  return map
}

export function computeStatBreakdown(sheet: SheetInput): StatBreakdowns {
  const race = getRaceById(sheet.raceId ?? '')
  const cls = getClassById(sheet.classId ?? '')
  const classTalents = getClassTalentsForSheet(sheet, cls, sheet.raceId)
  const talentNames = buildTalentNameMap(race, classTalents)
  const raceTalentIds = sheet.talents?.race ?? []
  const classTalentIds = Array.isArray(sheet.talents?.class)
    ? sheet.talents.class
    : sheet.talents?.class
      ? [sheet.talents.class]
      : []
  const allTalentIds = [...raceTalentIds, ...classTalentIds]

  const armorData = findArmorByName(sheet.armor)
  const attrs = sheet.attributes ?? { FUE: 10, DES: 10, CON: 10, INT: 10, SAB: 10, CAR: 10 }

  // DEF
  const defSources: StatSource[] = []
  addSource(defSources, 10, 'Base', 'base')
  if (armorData) addSource(defSources, armorData.defense, armorData.name, 'equipment')
  const defFromRace = race?.modifiers?.DEF ?? 0
  if (defFromRace !== 0) addSource(defSources, defFromRace, race!.name, 'race')
  const defFromTalents = sumTalentModifiers(allTalentIds, 'DEF', talentNames)
  defSources.push(...defFromTalents.sources)
  let defFromConditions = 0
  for (const [condId, active] of Object.entries(sheet.conditions ?? {})) {
    if (!active) continue
    const mod = meridian.conditionModifiers[condId]
    const val = mod?.DEF
    if (val != null && val !== 0) {
      defFromConditions += val
      addSource(defSources, val, mod?.label ?? condId, 'condition')
    }
  }
  const defTotal = 10 + (armorData?.defense ?? 0) + defFromRace + defFromTalents.total + defFromConditions

  // MOV
  const movSources: StatSource[] = []
  const movBase = race?.movBase ?? 50
  addSource(movSources, movBase, race ? `${race.name} (base)` : 'Base', 'race')
  const movBonus = cls?.movBonus ?? 0
  if (movBonus !== 0) addSource(movSources, movBonus, cls!.name, 'class')
  if (armorData) addSource(movSources, -armorData.movCost, `${armorData.name} (coste)`, 'equipment')
  let movFromConditions = 0
  for (const [condId, active] of Object.entries(sheet.conditions ?? {})) {
    if (!active) continue
    const mod = meridian.conditionModifiers[condId]
    const val = mod?.mov
    if (val != null && val !== 0) {
      movFromConditions += val
      addSource(movSources, val, mod?.label ?? condId, 'condition')
    }
  }
  const movTotal = Math.max(0, movBase + movBonus - (armorData?.movCost ?? 0) + movFromConditions)

  // PV (base 10 + mod(CON + talent CON))
  const conFromTalents = sumTalentModifiers(allTalentIds, 'CON', talentNames)
  const conEffective = (attrs.CON ?? 10) + conFromTalents.total
  const pvMod = attrModifier(conEffective)
  const pvSources: StatSource[] = []
  addSource(pvSources, 10, 'Base', 'base')
  addSource(pvSources, pvMod, `Constitución (${attrs.CON ?? 10})`, 'base')
  if (conFromTalents.sources.length) pvSources.push(...conFromTalents.sources)
  const pvTotal = Math.max(1, 10 + pvMod)

  // ATQ (nivel + talentos)
  const atqSources: StatSource[] = []
  const level = sheet.level ?? 1
  const prog = getLevelProgression(level, sheet.classId ?? '')
  const atqFromLevel = prog?.atq ?? 0
  if (atqFromLevel !== 0) addSource(atqSources, atqFromLevel, `Nivel ${level}`, 'level')
  const atqFromTalents = sumTalentModifiers(allTalentIds, 'ATQ', talentNames)
  atqSources.push(...atqFromTalents.sources)
  const atqTotal = atqFromLevel + atqFromTalents.total

  // Maná (solo hechicero)
  let manaBreakdown: StatBreakdown | null = null
  if (sheet.classId === 'hechicero') {
    const manaSources: StatSource[] = []
    addSource(manaSources, 10, 'Base (Hechicero)', 'base')
    const progMana = prog?.pod ?? 0
    if (progMana !== 0) addSource(manaSources, progMana, `Nivel ${level}`, 'level')
    const manaFromTalents = sumTalentModifiers(allTalentIds, 'mana', talentNames)
    manaSources.push(...manaFromTalents.sources)
    const manaTotal = 10 + progMana + manaFromTalents.total
    manaBreakdown = { total: manaTotal, sources: manaSources }
  }

  // Skills
  const skillKeys = ['alerta', 'comunicacion', 'manipulacion', 'subterfugio', 'supervivencia', 'erudicion'] as const
  const skillsBreakdown: Record<string, StatBreakdown> = {}
  for (const sk of skillKeys) {
    const skSources: StatSource[] = []
    const fromRace = race?.modifiers?.[sk] ?? 0
    if (fromRace !== 0) addSource(skSources, fromRace, race!.name, 'race')
    const fromTalents = sumTalentModifiers(allTalentIds, sk as ModifierKey, talentNames)
    skSources.push(...fromTalents.sources)
    const total = fromRace + fromTalents.total
    skillsBreakdown[sk] = { total, sources: skSources }
  }

  return {
    def: { total: defTotal, sources: defSources },
    mov: { total: movTotal, sources: movSources },
    pv: { total: pvTotal, sources: pvSources },
    atq: { total: atqTotal, sources: atqSources },
    mana: manaBreakdown,
    skills: skillsBreakdown,
  }
}
