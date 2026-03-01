import { Link, useParams, useLocation } from 'react-router-dom'

const sidebarLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: '📋' },
  { to: '/entities', label: 'Entidades', icon: '🗡️' },
  { to: '/rules', label: 'Reglas rápidas', icon: '📖' },
]

function CampaignSidebarLinks({ campaignId }: { campaignId: string }) {
  const base = `/campaign/${campaignId}`
  const location = useLocation()
  return (
    <>
      <Link
        to={base}
        className={`sidebar-link ${location.pathname === base && !location.pathname.includes('/combat') ? 'sidebar-link--active' : ''}`}
      >
        <span className="sidebar-icon">📖</span>
        Campaña
      </Link>
      <Link
        to={`${base}/rolls`}
        className={`sidebar-link ${location.pathname.includes('/rolls') ? 'sidebar-link--active' : ''}`}
      >
        <span className="sidebar-icon">🎲</span>
        Tiradas
      </Link>
    </>
  )
}

export default function Sidebar() {
  const { id: campaignId } = useParams()
  const location = useLocation()

  return (
    <aside className="dm-sidebar">
      <nav className="dm-sidebar-nav">
        <div className="sidebar-section">
          <span className="sidebar-section-title">General</span>
          {sidebarLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`sidebar-link ${(link.to === '/dashboard' ? location.pathname === '/dashboard' : location.pathname.startsWith(link.to)) ? 'sidebar-link--active' : ''}`}
            >
              <span className="sidebar-icon">{link.icon}</span>
              {link.label}
            </Link>
          ))}
        </div>
        {campaignId && (
          <div className="sidebar-section">
            <span className="sidebar-section-title">Campaña</span>
            <CampaignSidebarLinks campaignId={campaignId} />
          </div>
        )}
      </nav>
    </aside>
  )
}
