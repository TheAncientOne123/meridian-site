import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { json } from '../lib/api'

interface Participant {
  id: string
  name: string
  type: string
  statblock: {
    pv: number
    pvMax: number
    atq: number
    def: number
    initiative: number
    mov?: number
    states?: string[]
    notes?: string
  }
}

interface CombatData {
  id: string
  status: string
  participants: Participant[]
}

export default function Combat() {
  const { campaignId, combatId } = useParams()
  const { token } = useAuth()
  const [combat, setCombat] = useState<CombatData | null>(null)
  const [currentTurn, setCurrentTurn] = useState(0)
  const [criticalModal, setCriticalModal] = useState<{ target: Participant; amount: number } | null>(null)
  const [addNpcOpen, setAddNpcOpen] = useState(false)
  const [newNpc, setNewNpc] = useState({ name: '', pv: 10, atq: 0, def: 10, des: 10 })

  const refresh = () => {
    if (!token || !combatId) return
    json<CombatData>(`/combat/${combatId}`, { token }).then(setCombat).catch(console.error)
  }

  useEffect(() => {
    refresh()
  }, [token, combatId])

  async function applyDamage(participantId: string, amount: number, type: 'damage' | 'heal') {
    if (!token || !combatId) return
    try {
      await json(`/combat/${combatId}/apply`, {
        method: 'POST',
        token,
        body: JSON.stringify({ participantId, amount, eventType: type }),
      })
      refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error')
    }
  }

  async function togglePifia(participantId: string) {
    if (!token || !combatId || !combat) return
    const p = combat.participants.find((x) => x.id === participantId)
    if (!p) return
    const states = p.statblock.states ?? []
    const hasPifia = states.includes('pifia')
    const newStates = hasPifia ? states.filter((s) => s !== 'pifia') : [...states, 'pifia']
    try {
      await json(`/combat/${combatId}/participants/${participantId}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ statblock: { states: newStates } }),
      })
      refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error')
    }
  }

  async function addParticipant() {
    if (!token || !combatId) return
    try {
      await json(`/combat/${combatId}/participants`, {
        method: 'POST',
        token,
        body: JSON.stringify({
          name: newNpc.name || 'NPC',
          type: 'enemy',
          statblock: {
            pv: newNpc.pv,
            pvMax: newNpc.pv,
            atq: newNpc.atq,
            def: newNpc.def,
            initiative: newNpc.des,
            mov: 6,
            states: [],
          },
        }),
      })
      setAddNpcOpen(false)
      setNewNpc({ name: '', pv: 10, atq: 0, def: 10, des: 10 })
      refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error')
    }
  }

  function handleCritical(target: Participant, baseAmount: number) {
    setCriticalModal({ target, amount: baseAmount })
  }

  async function confirmCritical(useMaxDamage: boolean) {
    if (!criticalModal) return
    const { target, amount } = criticalModal
    const dmg = useMaxDamage ? amount + 1 : amount
    await applyDamage(target.id, dmg, 'damage')
    setCriticalModal(null)
  }

  async function endCombat() {
    if (!token || !combatId) return
    try {
      await json(`/combat/${combatId}/end`, {
        method: 'POST',
        token,
        body: JSON.stringify({}),
      })
      setCombat((c) => (c ? { ...c, status: 'ended' } : null))
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error')
    }
  }

  if (!combat) return <div className="loading">Cargando...</div>

  const participants = [...(combat.participants ?? [])].sort(
    (a, b) => (b.statblock.initiative ?? 0) - (a.statblock.initiative ?? 0)
  )
  const active = participants[currentTurn % Math.max(1, participants.length)]

  return (
    <div className="combat-page container">
      <Link to={`/campaign/${campaignId}`}>← Campaña</Link>
      <h1>Combate</h1>

      <div className="combat-turn-bar">
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => setCurrentTurn((i) => Math.max(0, i - 1))}
        >
          Anterior
        </button>
        <span className="combat-turn-label">
          Turno: <strong>{active?.name}</strong>
        </span>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => setCurrentTurn((i) => i + 1)}
        >
          Siguiente
        </button>
      </div>

      <div className="combat-participants">
        {participants.map((p) => {
          const isActive = active?.id === p.id
          const hasPifia = (p.statblock.states ?? []).includes('pifia')
          return (
            <div
              key={p.id}
              className={`combat-participant card-base ${isActive ? 'combat-participant--active' : ''}`}
            >
              <div className="combat-participant-header">
                <h3>{p.name}</h3>
                <span className="combat-participant-type">{p.type}</span>
                {hasPifia && <span className="badge badge--warning">Pifia (ventaja contra)</span>}
              </div>
              <div className="combat-participant-stats">
                <span>PV: {p.statblock.pv}/{p.statblock.pvMax}</span>
                <span>ATQ: {p.statblock.atq}</span>
                <span>DEF: {p.statblock.def}</span>
                {p.statblock.mov != null && <span>MOV: {p.statblock.mov}</span>}
              </div>
              <div className="combat-participant-actions">
                <input
                  type="number"
                  placeholder="Daño"
                  id={`dmg-${p.id}`}
                  className="input-base"
                  style={{ width: 60 }}
                />
                <button
                  type="button"
                  className="btn btn--destructive"
                  onClick={() => {
                    const inp = document.getElementById(`dmg-${p.id}`) as HTMLInputElement
                    const amt = Number(inp?.value) || 0
                    if (amt) applyDamage(p.id, amt, 'damage')
                    inp && (inp.value = '')
                  }}
                >
                  Daño
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => {
                    const inp = document.getElementById(`dmg-${p.id}`) as HTMLInputElement
                    const amt = Number(inp?.value) || 0
                    if (amt) handleCritical(p, amt)
                    inp && (inp.value = '')
                  }}
                >
                  Crítico
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => {
                    const inp = document.getElementById(`dmg-${p.id}`) as HTMLInputElement
                    const amt = Number(inp?.value) || 0
                    if (amt) applyDamage(p.id, amt, 'heal')
                    inp && (inp.value = '')
                  }}
                >
                  Curar
                </button>
                <button
                  type="button"
                  className={`btn btn--ghost ${hasPifia ? 'btn--destructive' : ''}`}
                  onClick={() => togglePifia(p.id)}
                  title="Pifia: ataques contra él con ventaja"
                >
                  {hasPifia ? 'Quitar pifia' : 'Pifia'}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="combat-footer">
        <button type="button" className="btn btn--secondary" onClick={() => setAddNpcOpen(true)}>
          + Añadir NPC/Enemigo
        </button>
        <button type="button" className="btn btn--ghost" onClick={endCombat}>
          Finalizar combate
        </button>
      </div>

      {addNpcOpen && (
        <div className="modal-overlay" onClick={() => setAddNpcOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Añadir enemigo</h3>
            <div className="create-npc-form">
              <div className="input-wrapper">
                <label className="input-label">Nombre</label>
                <input
                  className="input-base"
                  value={newNpc.name}
                  onChange={(e) => setNewNpc((n) => ({ ...n, name: e.target.value }))}
                  placeholder="Nombre"
                />
              </div>
              <div className="input-wrapper">
                <label className="input-label">PV</label>
                <input
                  type="number"
                  className="input-base"
                  value={newNpc.pv}
                  onChange={(e) => setNewNpc((n) => ({ ...n, pv: Number(e.target.value) || 10 }))}
                />
              </div>
              <div className="input-wrapper">
                <label className="input-label">ATQ</label>
                <input
                  type="number"
                  className="input-base"
                  value={newNpc.atq}
                  onChange={(e) => setNewNpc((n) => ({ ...n, atq: Number(e.target.value) || 0 }))}
                />
              </div>
              <div className="input-wrapper">
                <label className="input-label">DEF</label>
                <input
                  type="number"
                  className="input-base"
                  value={newNpc.def}
                  onChange={(e) => setNewNpc((n) => ({ ...n, def: Number(e.target.value) || 10 }))}
                />
              </div>
              <div className="input-wrapper">
                <label className="input-label">DES (iniciativa)</label>
                <input
                  type="number"
                  className="input-base"
                  value={newNpc.des}
                  onChange={(e) => setNewNpc((n) => ({ ...n, des: Number(e.target.value) || 10 }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn--ghost" onClick={() => setAddNpcOpen(false)}>
                  Cancelar
                </button>
                <button type="button" className="btn btn--primary" onClick={addParticipant}>
                  Añadir
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {criticalModal && (
        <div className="modal-overlay" onClick={() => setCriticalModal(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Crítico contra {criticalModal.target.name}</h3>
            <p className="modal-description">
              El atacante puede proponer una consecuencia especial. O aplicar daño máximo +1.
            </p>
            <div className="form-actions">
              <button type="button" className="btn btn--ghost" onClick={() => setCriticalModal(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => confirmCritical(true)}
              >
                Daño máx +1
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
