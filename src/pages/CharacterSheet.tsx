import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { json } from '../lib/api'
import { attrModifier } from '../lib/utils'
import {
  races,
  classes,
  factions,
  getHechiceroTalentsForRace,
} from '../lib/meridian'
import { computeStatBreakdown } from '../lib/statBreakdown'
import StatTooltip from '../components/ui/StatTooltip'

const ATTR_NAMES: Record<string, string> = {
  FUE: 'Fuerza',
  DES: 'Destreza',
  CON: 'Constitución',
  INT: 'Inteligencia',
  SAB: 'Sabiduría',
  CAR: 'Carisma',
}

const SKILL_NAMES: Record<string, string> = {
  alerta: 'Alerta',
  comunicacion: 'Comunicación',
  manipulacion: 'Manipulación',
  subterfugio: 'Subterfugio',
  supervivencia: 'Supervivencia',
  erudicion: 'Erudición',
}

interface Sheet {
  name?: string
  level?: number
  xp?: number
  raceId?: string
  classId?: string
  factionId?: string
  attributes?: Record<string, number>
  skills?: Record<string, number>
  combat?: { pv: number; pvMax: number; atq: number; def: number; mov: number; mana?: number }
  talents?: { race: string[]; class: string | string[] }
  inventory?: string[]
  weapons?: string[]
  armor?: string
  background?: string
  conditions?: Record<string, boolean>
}

interface Character {
  id: string
  sheet: Sheet
}

export default function CharacterSheet() {
  const { campaignId, characterId } = useParams()
  const { token } = useAuth()
  const [char, setChar] = useState<Character | null>(null)

  useEffect(() => {
    if (!token || !characterId) return
    json<Character>(`/characters/${characterId}`, { token }).then(setChar).catch(console.error)
  }, [token, characterId])

  async function updateSheet(updates: Partial<Sheet>) {
    if (!token || !characterId || !char) return
    try {
      const updated = await json<Character>(`/characters/${characterId}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ sheet: { ...char.sheet, ...updates } }),
      })
      setChar(updated)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error')
    }
  }

  if (!char) return <div className="loading">Cargando...</div>

  const s = char.sheet
  const attrs = s.attributes ?? { FUE: 10, DES: 10, CON: 10, INT: 10, SAB: 10, CAR: 10 }
  const skills = s.skills ?? { alerta: 0, comunicacion: 0, manipulacion: 0, subterfugio: 0, supervivencia: 0, erudicion: 0 }
  const combat = s.combat ?? { pv: 10, pvMax: 10, atq: 0, def: 0, mov: 6 }

  const race = races.find((r) => r.id === s.raceId)
  const cls = classes.find((c) => c.id === s.classId)
  const faction = factions.find((f) => f.id === s.factionId)

  const raceTalentIds = s.talents?.race ?? []
  const classTalentIds = Array.isArray(s.talents?.class) ? s.talents.class : s.talents?.class ? [s.talents.class] : []

  const raceTalentDescs = race?.talentos?.filter((t) => raceTalentIds.includes(t.id)) ?? []
  const hechiceroTalents = s.raceId && s.classId === 'hechicero' ? getHechiceroTalentsForRace(s.raceId) : undefined
  const classTalentDescs =
    cls?.talentos?.filter((t) => classTalentIds.includes(t.id)) ??
    (hechiceroTalents
      ? hechiceroTalents.filter((t) => classTalentIds.includes(t.id))
      : [])

  const breakdowns = computeStatBreakdown({
    raceId: s.raceId,
    classId: s.classId,
    level: s.level ?? 1,
    attributes: attrs,
    talents: s.talents,
    armor: s.armor,
    conditions: s.conditions,
  })

  return (
    <div className="character-sheet container">
      <Link to={`/campaign/${campaignId}`}>← Campaña</Link>

      <header className="character-sheet-header">
        <h1>{s.name ?? 'Personaje'}</h1>
        <div className="character-sheet-meta">
          {race && <span className="character-sheet-badge">{race.name}</span>}
          {cls && <span className="character-sheet-badge">{cls.name}</span>}
          {faction && <span className="character-sheet-badge">{faction.name}</span>}
          {s.level != null && <span>Nivel {s.level}</span>}
          {s.xp != null && <span>{s.xp} PE</span>}
        </div>
      </header>

      <div className="character-sheet-grid">
        <section className="character-sheet-section card-base">
          <h2>Atributos</h2>
          <div className="character-sheet-attrs">
            {(['FUE', 'DES', 'CON', 'INT', 'SAB', 'CAR'] as const).map((key) => {
              const val = attrs[key] ?? 10
              const mod = attrModifier(val)
              return (
                <div key={key} className="character-sheet-attr" title={ATTR_NAMES[key]}>
                  <span className="character-sheet-attr-name">{key}</span>
                  <output
                    className="character-sheet-attr-val input-base"
                    style={{ width: '3.5rem', textAlign: 'center' }}
                    aria-label={ATTR_NAMES[key]}
                  >
                    {val}
                  </output>
                  <span className="character-sheet-attr-mod">
                    {mod >= 0 ? '+' : ''}{mod}
                  </span>
                </div>
              )
            })}
          </div>
        </section>

        <section className="character-sheet-section card-base">
          <h2>Habilidades</h2>
          <div className="character-sheet-skills">
            {Object.entries(skills).map(([key, val]) => {
              const bd = breakdowns.skills[key]
              const display = bd ? bd.total : val
              return (
                <div key={key} className="character-sheet-skill">
                  <StatTooltip stat={key} breakdown={breakdowns.skills[key] ?? null}>
                    <label title={SKILL_NAMES[key] ?? key}>{SKILL_NAMES[key] ?? key}</label>
                  </StatTooltip>
                  <output
                    className="character-sheet-skill-val input-base"
                    style={{ width: '3rem' }}
                    aria-label={SKILL_NAMES[key] ?? key}
                  >
                    {display}
                  </output>
                </div>
              )
            })}
          </div>
        </section>

        <section className="character-sheet-section card-base character-sheet-combat">
          <h2>Combate</h2>
          <div className="character-sheet-combat-grid">
            <div>
              <StatTooltip stat="pv" breakdown={breakdowns.pv}>
                <label>PV</label>
              </StatTooltip>
              <output className="input-base" style={{ width: '4rem' }} aria-label="PV actual">{combat.pv}</output>
              <span> / {breakdowns.pv.total}</span>
            </div>
            {combat.mana != null && breakdowns.mana && (
              <div>
                <StatTooltip stat="mana" breakdown={breakdowns.mana}>
                  <label>Maná</label>
                </StatTooltip>
                <output className="input-base" style={{ width: '4rem' }} aria-label="Maná actual">{combat.mana}</output>
                <span> / {breakdowns.mana.total}</span>
              </div>
            )}
            <div>
              <StatTooltip stat="atq" breakdown={breakdowns.atq}>
                <label>ATQ</label>
              </StatTooltip>
              <output className="input-base" style={{ width: '4rem' }} aria-label="ATQ">{breakdowns.atq.total}</output>
            </div>
            <div>
              <StatTooltip stat="def" breakdown={breakdowns.def}>
                <label>DEF</label>
              </StatTooltip>
              <output className="input-base" style={{ width: '4rem' }} aria-label="DEF">{breakdowns.def.total}</output>
            </div>
            <div>
              <StatTooltip stat="mov" breakdown={breakdowns.mov}>
                <label>MOV</label>
              </StatTooltip>
              <output className="input-base" style={{ width: '4rem' }} aria-label="MOV">{breakdowns.mov.total}</output>
            </div>
          </div>
        </section>

        <section className="character-sheet-section card-base">
          <h2>Talentos de raza</h2>
          {raceTalentDescs.length > 0 ? (
            <ul className="character-sheet-talents">
              {raceTalentDescs.map((t) => (
                <li key={t.id}>
                  <strong>{t.name}</strong>
                  <p>{t.description}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="character-sheet-empty">Ninguno</p>
          )}
        </section>

        <section className="character-sheet-section card-base">
          <h2>Talento de clase</h2>
          {classTalentDescs.length > 0 ? (
            <ul className="character-sheet-talents">
              {classTalentDescs.map((t) => (
                <li key={t.id}>
                  <strong>{t.name}</strong>
                  <p>{t.description}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="character-sheet-empty">Ninguno</p>
          )}
        </section>

        <section className="character-sheet-section card-base character-sheet-wide">
          <h2>Armas</h2>
          <textarea
            value={(s.weapons ?? []).join('\n')}
            onChange={(e) =>
              updateSheet({
                weapons: e.target.value.split('\n').filter(Boolean),
              })
            }
            className="input-base"
            rows={2}
            style={{ width: '100%' }}
          />
        </section>

        <section className="character-sheet-section card-base character-sheet-wide">
          <h2>Inventario</h2>
          <textarea
            value={(s.inventory ?? []).join('\n')}
            onChange={(e) =>
              updateSheet({
                inventory: e.target.value.split('\n').filter(Boolean),
              })
            }
            className="input-base"
            rows={5}
            style={{ width: '100%' }}
          />
        </section>

        <section className="character-sheet-section card-base character-sheet-wide">
          <h2>Trasfondo</h2>
          <textarea
            value={s.background ?? ''}
            onChange={(e) => updateSheet({ background: e.target.value })}
            className="input-base"
            rows={4}
            style={{ width: '100%' }}
            placeholder="Historia del personaje..."
          />
        </section>

        <section className="character-sheet-section character-sheet-rules-link">
          <Link to="/rules" className="btn btn--ghost">
            Ver reglas rápidas
          </Link>
        </section>
      </div>
    </div>
  )
}
