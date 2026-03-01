import { useState } from 'react'

export interface RaceTalent {
  id: string
  name: string
  description: string
}

export interface Race {
  id: string
  name: string
  description: string
  movBase?: number
  modifiers: Record<string, number>
  talentos: RaceTalent[]
}

interface RaceCardProps {
  race: Race
  selected: boolean
  selectedTalents: string[]
  onSelect: () => void
  onTalentsChange: (talents: string[]) => void
}

export default function RaceCard({
  race,
  selected,
  selectedTalents,
  onSelect,
  onTalentsChange,
}: RaceCardProps) {
  const [expanded, setExpanded] = useState(false)

  function toggleTalent(id: string) {
    if (selectedTalents.includes(id)) {
      onTalentsChange(selectedTalents.filter((t) => t !== id))
    } else if (selectedTalents.length < 2) {
      onTalentsChange([...selectedTalents, id])
    }
  }

  const modStr = Object.entries(race.modifiers || {})
    .map(([k, v]) => `${v >= 0 ? '+' : ''}${v} ${k}`)
    .join(', ') || 'Sin modificadores'

  return (
    <div
      className={`race-card card-base ${selected ? 'race-card--selected' : ''}`}
      style={{ borderColor: selected ? 'var(--accent-gold)' : undefined }}
    >
      <div
        className="race-card-header"
        onClick={() => setExpanded(!expanded)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && setExpanded(!expanded)}
      >
        <div className="race-card-title-row">
          <h4 className="race-card-name">{race.name}</h4>
          {race.movBase != null && (
            <span className="race-card-mov">MOV {race.movBase}</span>
          )}
        </div>
        <p className="race-card-mods">{modStr}</p>
        <span className="race-card-expand">{expanded ? '−' : '+'}</span>
      </div>
      {expanded && (
        <div className="race-card-body">
          <p className="race-card-desc">{race.description}</p>
          <div className="race-card-actions">
            <button
              type="button"
              className={`btn ${selected ? 'btn--primary' : 'btn--secondary'}`}
              onClick={onSelect}
            >
              {selected ? 'Seleccionada' : 'Elegir raza'}
            </button>
          </div>
          {selected && race.talentos?.length > 0 && (
            <div className="race-card-talents">
              <p className="race-card-talents-label">Talento de raza (elige 2)</p>
              {race.talentos.map((t) => (
                <label key={t.id} className="race-card-talent">
                  <input
                    type="checkbox"
                    checked={selectedTalents.includes(t.id)}
                    onChange={() => toggleTalent(t.id)}
                    disabled={!selectedTalents.includes(t.id) && selectedTalents.length >= 2}
                  />
                  <span className="race-card-talent-name">{t.name}</span>
                  <p className="race-card-talent-desc">{t.description}</p>
                </label>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
