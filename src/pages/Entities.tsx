import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { json } from '../lib/api'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'

const TYPES = ['place', 'npc', 'enemy', 'ally', 'faction', 'object', 'rule', 'note'] as const

interface Entity {
  id: string
  type: string
  title: string
  visibility: string
}

export default function Entities() {
  const { token } = useAuth()
  const [entities, setEntities] = useState<Entity[]>([])
  const [filter, setFilter] = useState('')

  useEffect(() => {
    if (!token) return
    const q = filter ? `?type=${filter}` : ''
    json<Entity[]>(`/entities${q}`, { token: token ?? undefined }).then(setEntities).catch(console.error)
  }, [token, filter])

  async function handleCreate() {
    const type = prompt('Tipo (place, npc, enemy, ally, faction, object, rule, note)')
    const title = prompt('Título')
    if (!type || !title) return
    try {
      await json('/entities', {
        method: 'POST',
        token: token ?? undefined,
        body: JSON.stringify({ type, title }),
      })
      const list = await json<Entity[]>(`/entities${filter ? `?type=${filter}` : ''}`, { token: token ?? undefined })
      setEntities(list)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error')
    }
  }

  return (
    <div className="entities-page">
      <header className="entities-header">
        <h1>Entidades del mundo</h1>
        <div className="entities-actions">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="entities-filter"
          >
            <option value="">Todos</option>
            {TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <Button variant="secondary" onClick={handleCreate}>
            + Nueva entidad
          </Button>
        </div>
      </header>
      <div className="entities-grid">
        {entities.map((e) => (
          <Card key={e.id} className="entity-card">
            <Badge variant="neutral" className="entity-type-badge">{e.type}</Badge>
            <h3 className="entity-title">{e.title}</h3>
            <span className="entity-visibility">{e.visibility}</span>
          </Card>
        ))}
      </div>
    </div>
  )
}
