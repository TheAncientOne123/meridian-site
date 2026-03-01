import { Hono } from 'hono'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const meridianPath = join(__dirname, '../../src/data/meridian.json')
const meridian = JSON.parse(readFileSync(meridianPath, 'utf-8')) as {
  races: unknown[]
  classes: unknown[]
  factions: unknown[]
  equipment: { armor: unknown[]; weaponsMelee: unknown[]; weaponsRanged: unknown[] }
}

export const referenceRoutes = new Hono()

referenceRoutes.get('/races', (c) => c.json(meridian.races))
referenceRoutes.get('/classes', (c) => c.json(meridian.classes))
referenceRoutes.get('/factions', (c) => c.json(meridian.factions))
referenceRoutes.get('/equipment', (c) => {
  const eq = [
    ...meridian.equipment.armor.map((a: { id: string; name: string; defense: number; movCost: number }) => ({
      id: a.id,
      name: a.name,
      category: 'armor',
      meta: { defense: a.defense, movCost: a.movCost },
    })),
    ...meridian.equipment.weaponsMelee.map((w: { id: string; name: string; damage: string; cost: string }) => ({
      id: w.id,
      name: w.name,
      category: 'weapon_melee',
      meta: { damage: w.damage, cost: w.cost },
    })),
    ...meridian.equipment.weaponsRanged.map((w: { id: string; name: string; damage: string; cost: string }) => ({
      id: w.id,
      name: w.name,
      category: 'weapon_ranged',
      meta: { damage: w.damage, cost: w.cost },
    })),
  ]
  return c.json(eq)
})
