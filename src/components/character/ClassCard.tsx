import { useState } from 'react'

export interface ClassTalent {
  id: string
  name: string
  description: string
}

export interface Class {
  id: string
  name: string
  description: string
  movBonus?: number
  allowedRaces: string[]
  specialRules?: string | null
  talentos: ClassTalent[]
}

interface ClassCardProps {
  cls: Class
  raceId: string
  selected: boolean
  selectedTalent: string
  availableTalents: ClassTalent[]
  onSelect: () => void
  onTalentChange: (talentId: string) => void
}

export default function ClassCard({
  cls,
  raceId,
  selected,
  selectedTalent,
  availableTalents,
  onSelect,
  onTalentChange,
}: ClassCardProps) {
  const [expanded, setExpanded] = useState(false)
  const allowed = !cls.allowedRaces?.length || cls.allowedRaces.includes(raceId)

  return (
    <div
      className={`class-card card-base ${!allowed ? 'class-card--disabled' : ''} ${selected ? 'class-card--selected' : ''}`}
      style={{
        opacity: allowed ? 1 : 0.6,
        borderColor: selected ? 'var(--accent-gold)' : undefined,
      }}
    >
      <div
        className="class-card-header"
        onClick={() => allowed && setExpanded(!expanded)}
        role="button"
        tabIndex={allowed ? 0 : -1}
        onKeyDown={(e) => allowed && e.key === 'Enter' && setExpanded(!expanded)}
      >
        <div className="class-card-title-row">
          <h4 className="class-card-name">{cls.name}</h4>
          {cls.movBonus != null && cls.movBonus > 0 && (
            <span className="class-card-mov">+{cls.movBonus} MOV</span>
          )}
        </div>
        {!allowed && <span className="class-card-disabled">No disponible para tu raza</span>}
        <span className="class-card-expand">{expanded ? '−' : '+'}</span>
      </div>
      {expanded && allowed && (
        <div className="class-card-body">
          <p className="class-card-desc">{cls.description}</p>
          {cls.specialRules && (
            <p className="class-card-rules">
              <strong>Regla especial:</strong> {cls.specialRules}
            </p>
          )}
          <div className="class-card-actions">
            <button
              type="button"
              className={`btn ${selected ? 'btn--primary' : 'btn--secondary'}`}
              onClick={onSelect}
            >
              {selected ? 'Seleccionada' : 'Elegir clase'}
            </button>
          </div>
          {selected && availableTalents.length > 0 && (
            <div className="class-card-talents">
              <p className="class-card-talents-label">Talento de clase (elige 1)</p>
              {availableTalents.map((t) => (
                <label key={t.id} className="class-card-talent">
                  <input
                    type="radio"
                    name={`class-talent-${cls.id}`}
                    checked={selectedTalent === t.id}
                    onChange={() => onTalentChange(t.id)}
                  />
                  <span className="class-card-talent-name">{t.name}</span>
                  <p className="class-card-talent-desc">{t.description}</p>
                </label>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
