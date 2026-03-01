import Card from '../ui/Card'
import Button from '../ui/Button'
import Badge from '../ui/Badge'

export interface CampaignCardData {
  id: string
  name: string
  inviteCode?: string | null
  playerCount: number
  sessionCount: number
  lastActivityAt: string
  activeCombatId: string | null
}

interface CampaignCardProps {
  campaign: CampaignCardData
}

function formatRelativeTime(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffMins < 1) return 'Ahora'
  if (diffMins < 60) return `Hace ${diffMins} min`
  if (diffHours < 24) return `Hace ${diffHours}h`
  if (diffDays < 7) return `Hace ${diffDays} días`
  return d.toLocaleDateString()
}

export default function CampaignCard({ campaign }: CampaignCardProps) {
  return (
    <Card
      variant={campaign.activeCombatId ? 'state' : 'default'}
      className="campaign-card"
      as="article"
    >
      <div className="campaign-card-header">
        <h3 className="campaign-card-title">{campaign.name}</h3>
        {campaign.activeCombatId && (
          <Badge variant="combat">Combate activo</Badge>
        )}
      </div>
      <div className="campaign-card-stats">
        <span>{campaign.playerCount} jugador{campaign.playerCount !== 1 ? 'es' : ''}</span>
        <span>•</span>
        <span>{campaign.sessionCount} sesión{campaign.sessionCount !== 1 ? 'es' : ''}</span>
        <span>•</span>
        <span>{formatRelativeTime(campaign.lastActivityAt)}</span>
      </div>
      <div className="campaign-card-actions">
        <Button variant="primary" to={`/campaign/${campaign.id}`}>Entrar</Button>
        {campaign.activeCombatId && (
          <Button variant="secondary" to={`/campaign/${campaign.id}/combat/${campaign.activeCombatId}`}>
            Ir al combate
          </Button>
        )}
      </div>
    </Card>
  )
}
