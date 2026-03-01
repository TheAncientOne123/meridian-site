import { Link } from 'react-router-dom'

interface RollActivity {
  id: string
  campaignId: string
  campaignName?: string
  createdAt: string
  context?: string | null
  rollData?: { type?: string; result?: number; natural?: number }
}

interface CombatActivity {
  id: string
  campaignId: string
  campaignName?: string
  status: string
  updatedAt: string
}

interface RecentActivityProps {
  rolls: RollActivity[]
  combats: CombatActivity[]
}

function formatTime(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffMins < 1) return 'Ahora'
  if (diffMins < 60) return `${diffMins} min`
  if (diffHours < 24) return `${diffHours}h`
  if (diffDays < 7) return `${diffDays}d`
  return d.toLocaleDateString()
}

export default function RecentActivity({ rolls, combats }: RecentActivityProps) {
  const items: { type: 'roll' | 'combat'; data: RollActivity | CombatActivity }[] = [
    ...rolls.map((r) => ({ type: 'roll' as const, data: r })),
    ...combats.map((c) => ({ type: 'combat' as const, data: c })),
  ].sort((a, b) => {
    const dateA = a.type === 'combat' ? (a.data as CombatActivity).updatedAt : (a.data as RollActivity).createdAt
    const dateB = b.type === 'combat' ? (b.data as CombatActivity).updatedAt : (b.data as RollActivity).createdAt
    return new Date(dateB).getTime() - new Date(dateA).getTime()
  }).slice(0, 8)

  if (items.length === 0) {
    return (
      <div className="recent-activity">
        <h3 className="recent-activity-title">Actividad reciente</h3>
        <p className="recent-activity-empty">Sin actividad aún</p>
      </div>
    )
  }

  return (
    <div className="recent-activity">
      <h3 className="recent-activity-title">Actividad reciente</h3>
      <ul className="recent-activity-list">
        {items.map((item) =>
          item.type === 'roll' ? (
            <li key={`roll-${item.data.id}`} className="recent-activity-item">
              <span className="recent-activity-icon">🎲</span>
              <div className="recent-activity-content">
                <Link to={`/campaign/${item.data.campaignId}/rolls`} className="recent-activity-link">
                  Tirada en {(item.data as RollActivity).campaignName || 'Campaña'}
                </Link>
                <span className="recent-activity-meta">
                  {(item.data as RollActivity).rollData?.result !== undefined &&
                    `Resultado: ${(item.data as RollActivity).rollData?.result}`}
                  {' · '}
                  {formatTime((item.data as RollActivity).createdAt)}
                </span>
              </div>
            </li>
          ) : (
            <li key={`combat-${item.data.id}`} className="recent-activity-item">
              <span className="recent-activity-icon">⚔️</span>
              <div className="recent-activity-content">
                <Link
                  to={`/campaign/${item.data.campaignId}/combat/${item.data.id}`}
                  className="recent-activity-link"
                >
                  Combate {(item.data as CombatActivity).status === 'active' ? 'activo' : 'finalizado'} en{' '}
                  {(item.data as CombatActivity).campaignName || 'Campaña'}
                </Link>
                <span className="recent-activity-meta">{formatTime((item.data as CombatActivity).updatedAt)}</span>
              </div>
            </li>
          )
        )}
      </ul>
    </div>
  )
}
