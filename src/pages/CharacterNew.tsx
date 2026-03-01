import { useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { json } from '../lib/api'
import { attrModifier } from '../lib/utils'
import {
  races,
  classes,
  factions,
  equipmentForCreator,
  getHechiceroTalentsForRace,
} from '../lib/meridian'
import AttributeRoller from '../components/character/AttributeRoller'
import RaceCard from '../components/character/RaceCard'
import ClassCard from '../components/character/ClassCard'
import FactionSelector from '../components/character/FactionSelector'
import type { Race } from '../components/character/RaceCard'
import type { Class as ClassType } from '../components/character/ClassCard'

export default function CharacterNew() {
  const { campaignId } = useParams()
  const { token } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [attributes, setAttributes] = useState<Record<string, number>>({})
  const [raceId, setRaceId] = useState('')
  const [classId, setClassId] = useState('')
  const [raceTalents, setRaceTalents] = useState<string[]>([])
  const [classTalent, setClassTalent] = useState('')
  const [factionId, setFactionId] = useState('')
  const [background, setBackground] = useState('')
  const [armorId, setArmorId] = useState('')
  const [weaponIds, setWeaponIds] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const race = races.find((r) => r.id === raceId)
  const cls = classes.find((c) => c.id === classId)

  const isElfLadron = raceId === 'elfo' && classId === 'ladron'
  const hechiceroSpecial = classId === 'hechicero' && raceId ? getHechiceroTalentsForRace(raceId) : undefined

  const equipment = equipmentForCreator
  const armor = equipment.find((e) => e.id === armorId && e.category === 'armor')
  const weapons = equipment.filter(
    (e) =>
      weaponIds.includes(e.id) &&
      (e.category === 'weapon_melee' || e.category === 'weapon_ranged')
  )

  const movBase = race?.movBase ?? 50
  const movBonus = cls?.movBonus ?? 0
  const armorMovCost = (armor?.meta as { movCost?: number })?.movCost ?? 0
  const defBase = 10
  const defFromArmor = (armor?.meta as { defense?: number })?.defense ?? 0
  const defFromRace = race?.modifiers?.DEF ?? 0
  const initialDef = defBase + defFromArmor + defFromRace
  const conMod = attrModifier(attributes.CON ?? 10)
  const initialPv = Math.max(1, 10 + conMod)

  function getClassTalentsForElfLadron(): string[] {
    if (!isElfLadron || !cls) return []
    return cls.talentos.map((t) => t.id)
  }

  const elfLadronTalents = getClassTalentsForElfLadron()

  const canSubmit =
    name &&
    Object.keys(attributes).length === 6 &&
    raceId &&
    classId &&
    (isElfLadron ? true : classTalent || cls?.talentos?.length === 0) &&
    raceTalents.length === 2

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!token || !campaignId || !canSubmit) return
    setLoading(true)
    try {
      const raceMods = race?.modifiers ?? {}
      const skills = {
        alerta: raceMods.alerta ?? 0,
        comunicacion: 0,
        manipulacion: 0,
        subterfugio: raceMods.subterfugio ?? 0,
        supervivencia: raceMods.supervivencia ?? 0,
        erudicion: 0,
      }
      const sheet = {
        name,
        raceId,
        classId,
        factionId: factionId || undefined,
        background: background || undefined,
        attributes: {
          FUE: attributes.FUE ?? 10,
          DES: attributes.DES ?? 10,
          CON: attributes.CON ?? 10,
          INT: attributes.INT ?? 10,
          SAB: attributes.SAB ?? 10,
          CAR: attributes.CAR ?? 10,
        },
        skills,
        combat: {
          pv: initialPv,
          pvMax: initialPv,
          atq: 0,
          def: initialDef,
          mov: movBase + movBonus - armorMovCost,
          mana: classId === 'hechicero' ? 10 : undefined,
        },
        talents: {
          race: raceTalents,
          class: isElfLadron ? elfLadronTalents : classTalent || '',
        },
        inventory: ['Mochila', 'Raciones de viaje'],
        weapons: weapons.map((w) => w.name),
        armor: armor?.name,
      }
      const char = await json<{ id: string }>(`/characters/campaign/${campaignId}`, {
        method: 'POST',
        token,
        body: JSON.stringify({ sheet }),
      })
      navigate(`/campaign/${campaignId}/character/${char.id}`)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="character-new container">
      <Link to={`/campaign/${campaignId}`}>← Campaña</Link>
      <h1>Nuevo personaje</h1>

      <form onSubmit={handleSubmit} className="character-new-form">
        <section className="character-new-section">
          <h2>1. Nombre</h2>
          <input
            className="input-base"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del personaje"
            required
            style={{ width: '100%', maxWidth: 300 }}
          />
        </section>

        <section className="character-new-section">
          <h2>2. Atributos</h2>
          <p className="character-new-hint">
            Tira 3d6 seis veces y asigna cada resultado a un atributo.
          </p>
          <AttributeRoller values={attributes} onChange={setAttributes} />
        </section>

        <section className="character-new-section">
          <h2>3. Raza</h2>
          <p className="character-new-hint">Elige una raza y 2 talentos.</p>
          <div className="race-cards-grid">
            {races.map((r) => (
              <RaceCard
                key={r.id}
                race={r as Race}
                selected={raceId === r.id}
                selectedTalents={raceId === r.id ? raceTalents : []}
                onSelect={() => {
                  setRaceId(r.id)
                  setRaceTalents([])
                  if (classId && !classes.find((c) => c.id === classId)?.allowedRaces?.includes(r.id)) {
                    setClassId('')
                    setClassTalent('')
                  }
                }}
                onTalentsChange={setRaceTalents}
              />
            ))}
          </div>
        </section>

        <section className="character-new-section">
          <h2>4. Clase</h2>
          <p className="character-new-hint">
            {isElfLadron
              ? 'Como elfo ladrón obtienes los 3 talentos automáticamente.'
              : 'Elige una clase y 1 talento.'}
          </p>
          <div className="class-cards-grid">
            {classes.map((c) => (
              <ClassCard
                key={c.id}
                cls={c as ClassType}
                raceId={raceId}
                selected={classId === c.id}
                selectedTalent={classTalent}
                availableTalents={
                  hechiceroSpecial && c.id === 'hechicero'
                    ? hechiceroSpecial
                    : c.talentos
                }
                onSelect={() => {
                  setClassId(c.id)
                  setClassTalent('')
                }}
                onTalentChange={setClassTalent}
              />
            ))}
          </div>
        </section>

        <section className="character-new-section">
          <h2>5. Facción</h2>
          <FactionSelector
            factions={factions}
            value={factionId}
            onChange={setFactionId}
          />
        </section>

        <section className="character-new-section">
          <h2>6. Trasfondo</h2>
          <textarea
            className="input-base"
            value={background}
            onChange={(e) => setBackground(e.target.value)}
            placeholder="Historia y trasfondo del personaje..."
            rows={4}
            style={{ width: '100%' }}
          />
        </section>

        <section className="character-new-section">
          <h2>7. Equipo</h2>
          <div className="equipment-selector">
            <div>
              <label className="input-label">Armadura</label>
              <select
                className="input-base"
                value={armorId}
                onChange={(e) => setArmorId(e.target.value)}
                style={{ width: '100%', marginTop: 'var(--space-2)' }}
              >
                <option value="">Ninguna</option>
                {equipment
                  .filter((e) => e.category === 'armor')
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} (DEF +{(e.meta as { defense?: number })?.defense ?? 0}, MOV {(e.meta as { movCost?: number })?.movCost ?? 0})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="input-label">Armas</label>
              <select
                className="input-base"
                value=""
                onChange={(e) => {
                  const v = e.target.value
                  if (v && !weaponIds.includes(v)) {
                    setWeaponIds([...weaponIds, v])
                  }
                  e.target.value = ''
                }}
                style={{ width: '100%', marginTop: 'var(--space-2)' }}
              >
                <option value="">Añadir arma...</option>
                {equipment
                  .filter(
                    (e) =>
                      (e.category === 'weapon_melee' || e.category === 'weapon_ranged') &&
                      !weaponIds.includes(e.id)
                  )
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} ({(e.meta as { damage?: string })?.damage ?? '-'})
                    </option>
                  ))}
              </select>
              {weapons.length > 0 && (
                <ul className="equipment-list">
                  {weapons.map((w) => (
                    <li key={w.id}>
                      {w.name}{' '}
                      <button
                        type="button"
                        className="btn btn--ghost"
                        style={{ padding: '0 var(--space-1)', fontSize: '0.75rem' }}
                        onClick={() => setWeaponIds(weaponIds.filter((id) => id !== w.id))}
                      >
                        Quitar
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        <div className="character-new-submit">
          <button
            type="submit"
            className="btn btn--primary"
            disabled={loading || !canSubmit}
          >
            {loading ? 'Creando...' : 'Crear personaje'}
          </button>
        </div>
      </form>
    </div>
  )
}
