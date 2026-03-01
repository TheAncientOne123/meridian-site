import { useState } from 'react'
import { attrModifier } from '../../lib/utils'

const ATTR_ORDER = ['FUE', 'DES', 'CON', 'INT', 'SAB', 'CAR'] as const
const ATTR_NAMES: Record<string, string> = {
  FUE: 'Fuerza',
  DES: 'Destreza',
  CON: 'Constitución',
  INT: 'Inteligencia',
  SAB: 'Sabiduría',
  CAR: 'Carisma',
}

function roll3d6(): number {
  return (
    Math.floor(Math.random() * 6) +
    1 +
    Math.floor(Math.random() * 6) +
    1 +
    Math.floor(Math.random() * 6) +
    1
  )
}

export interface AttributeRollerProps {
  values: Record<string, number>
  onChange: (values: Record<string, number>) => void
}

export default function AttributeRoller({ values: _values, onChange }: AttributeRollerProps) {
  const [rolls, setRolls] = useState<number[]>([])
  const [assignments, setAssignments] = useState<Record<string, number>>({})

  function handleRoll() {
    const newRolls = Array.from({ length: 6 }, () => roll3d6())
    setRolls(newRolls)
    setAssignments({})
    onChange({})
  }

  function assignRoll(attr: string, rollIndex: number) {
    const roll = rolls[rollIndex]
    if (roll == null) return
    const usedIndices = new Set(Object.values(assignments))
    if (usedIndices.has(rollIndex) && assignments[attr] !== rollIndex) return
    const newAssignments = { ...assignments, [attr]: rollIndex }
    setAssignments(newAssignments)
    const newValues: Record<string, number> = {}
    ATTR_ORDER.forEach((a) => {
      const idx = newAssignments[a]
      if (idx != null) newValues[a] = rolls[idx]
    })
    onChange(newValues)
  }

  const usedIndices = new Set(Object.values(assignments))

  return (
    <div className="attribute-roller">
      <div className="attribute-roller-actions">
        <button type="button" className="btn btn--secondary" onClick={handleRoll}>
          Tirar 3d6 × 6
        </button>
      </div>
      {rolls.length > 0 && (
        <div className="attribute-roller-results">
          <p className="attribute-roller-label">Resultados: {rolls.join(', ')}</p>
          <p className="attribute-roller-hint">Asigna cada resultado a un atributo</p>
          <div className="attribute-roller-grid">
            {ATTR_ORDER.map((attr) => {
              const rollIdx = assignments[attr]
              const val = rollIdx != null ? rolls[rollIdx] : 0
              const mod = val ? attrModifier(val) : null
              return (
                <div key={attr} className="attribute-roller-attr">
                  <span className="attribute-roller-attr-name">{ATTR_NAMES[attr]}</span>
                  <div className="attribute-roller-attr-value">
                    {val > 0 ? (
                      <>
                        <span>{val}</span>
                        <span className="attribute-roller-mod">
                          ({mod != null && mod >= 0 ? '+' : ''}{mod})
                        </span>
                      </>
                    ) : (
                      <select
                        value=""
                        onChange={(e) => {
                          const idx = parseInt(e.target.value, 10)
                          if (!isNaN(idx) && !usedIndices.has(idx)) assignRoll(attr, idx)
                        }}
                        className="input-base"
                        style={{ width: '100%', minWidth: 80 }}
                      >
                        <option value="">Asignar...</option>
                        {rolls.map((r, i) => (
                          <option key={i} value={i} disabled={usedIndices.has(i)}>
                            {r} {usedIndices.has(i) ? '(usado)' : ''}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
