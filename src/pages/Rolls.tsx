import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { json } from '../lib/api'

const DICE = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100', '2d20', '3d6'] as const
const MODES = [
  { value: 'normal', label: 'Normal' },
  { value: 'ventaja', label: 'Ventaja (2d20, mayor)' },
  { value: 'desventaja', label: 'Desventaja (2d20, menor)' },
  { value: 'rol_enfatizado', label: 'Rol Emfatizado (2d20, más lejano a 10)' },
] as const
const CONTEXTS = [
  { value: 'combat', label: 'Combate' },
  { value: 'exploration', label: 'Exploración' },
  { value: 'other', label: 'Otro' },
] as const

interface Roll {
  id: string
  rollData: {
    type: string
    modifier?: number
    result: number
    natural?: number
    rolls?: number[]
    mode?: string
  }
  context: string
  createdAt: string
}

export default function Rolls() {
  const { campaignId } = useParams()
  const { token } = useAuth()
  const [rolls, setRolls] = useState<Roll[]>([])
  const [selectedType, setSelectedType] = useState<string>('d20')
  const [mode, setMode] = useState<string>('normal')
  const [modifier, setModifier] = useState(0)
  const [context, setContext] = useState<string>('combat')
  const [manualResult, setManualResult] = useState('')

  useEffect(() => {
    if (!token || !campaignId) return
    json<Roll[]>(`/rolls/campaign/${campaignId}`, { token }).then(setRolls).catch(console.error)
  }, [token, campaignId])

  async function doRoll() {
    if (!token || !campaignId) return
    try {
      const body: Record<string, unknown> = {
        campaignId,
        type: selectedType,
        modifier,
        context,
        mode: mode !== 'normal' ? mode : undefined,
      }
      if (manualResult) body.manualResult = Number(manualResult)
      const roll = await json<Roll>('/rolls', {
        method: 'POST',
        token,
        body: JSON.stringify(body),
      })
      setRolls((r) => [roll, ...r])
      setManualResult('')
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error')
    }
  }

  return (
    <div className="rolls-page container">
      <Link to={`/campaign/${campaignId}`}>← Campaña</Link>
      <h1>Tiradas</h1>

      <div className="rolls-form card-base">
        <h2>Nueva tirada</h2>
        <div className="rolls-form-row">
          <div className="input-wrapper">
            <label className="input-label">Dado</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="input-base"
            >
              {DICE.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div className="input-wrapper">
            <label className="input-label">Modo</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="input-base"
            >
              {MODES.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>
          <div className="input-wrapper">
            <label className="input-label">Modificador</label>
            <input
              type="number"
              className="input-base"
              value={modifier}
              onChange={(e) => setModifier(Number(e.target.value) || 0)}
              style={{ width: 70 }}
            />
          </div>
          <div className="input-wrapper">
            <label className="input-label">Contexto</label>
            <select
              value={context}
              onChange={(e) => setContext(e.target.value)}
              className="input-base"
            >
              {CONTEXTS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <button type="button" className="btn btn--primary" onClick={doRoll}>
            Tirar
          </button>
        </div>
        <div className="rolls-manual" style={{ marginTop: 'var(--space-3)' }}>
          <label className="input-label">Resultado manual (dado físico)</label>
          <input
            type="number"
            placeholder="Ej: 15"
            value={manualResult}
            onChange={(e) => setManualResult(e.target.value)}
            className="input-base"
            style={{ width: 80, marginLeft: 'var(--space-2)' }}
          />
        </div>
      </div>

      <div className="rolls-history card-base">
        <h2>Historial</h2>
        <ul className="rolls-history-list">
          {rolls.map((r) => (
            <li key={r.id} className="rolls-history-item">
              <strong>{r.rollData.type}</strong>
              {r.rollData.mode && (
                <span className="rolls-history-mode"> [{r.rollData.mode}]</span>
              )}
              {r.rollData.modifier ? ` +${r.rollData.modifier}` : ''}
              {' → '}
              <strong>{r.rollData.result}</strong>
              {r.rollData.rolls && r.rollData.rolls.length > 1 && (
                <span className="rolls-history-rolls">
                  {' '}({r.rollData.rolls.join(', ')})
                </span>
              )}
              {r.rollData.natural != null && r.rollData.rolls?.length === 1 && (
                <span className="rolls-history-natural"> natural: {r.rollData.natural}</span>
              )}
              <span className="rolls-history-date">
                {new Date(r.createdAt).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
