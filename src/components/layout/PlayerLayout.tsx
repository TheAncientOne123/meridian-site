import { Link, Outlet, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Button from '../ui/Button'

export default function PlayerLayout() {
  const { user, logout } = useAuth()
  const { id, campaignId } = useParams()
  const activeCampaignId = campaignId || id

  return (
    <div className="player-layout">
      <header className="player-header">
        <Link to="/dashboard" className="player-logo">
          Meridyan
        </Link>
        <nav className="player-nav">
          <Link to="/dashboard">Mis campañas</Link>
          {activeCampaignId && (
            <>
              <Link to={`/campaign/${activeCampaignId}`}>Campaña</Link>
              <Link to={`/campaign/${activeCampaignId}/rolls`}>Tiradas</Link>
            </>
          )}
          <Link to="/rules">Reglas</Link>
        </nav>
        <span className="player-email">{user?.email}</span>
        <Button variant="ghost" onClick={logout}>Salir</Button>
      </header>
      <main className="player-main">
        <Outlet />
      </main>
    </div>
  )
}
