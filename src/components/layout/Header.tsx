import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Button from '../ui/Button'

function Breadcrumb() {
  const location = useLocation()
  const pathnames = location.pathname.split('/').filter(Boolean)

  if (pathnames.length === 0 || (pathnames.length === 1 && pathnames[0] === 'dashboard')) {
    return <span className="breadcrumb">Inicio</span>
  }

  const crumbs = [{ path: '/dashboard', label: 'Inicio' }]
  let currentPath = ''
  for (let i = 0; i < pathnames.length; i++) {
    currentPath += `/${pathnames[i]}`
    const part = pathnames[i]
    const label =
      part === 'campaign' && pathnames[i + 1]
        ? `Campaña`
        : part === 'combat'
          ? 'Combate'
          : part === 'character'
            ? pathnames[i + 2] === 'new'
              ? 'Nuevo personaje'
              : 'Personaje'
            : part === 'rolls'
              ? 'Tiradas'
              : part === 'entities'
                ? 'Entidades'
                : part
    if (part === 'campaign' && pathnames[i + 1]) {
      i++
      currentPath += `/${pathnames[i]}`
    }
    crumbs.push({ path: currentPath, label })
  }

  return (
    <nav className="breadcrumb-nav" aria-label="Breadcrumb">
      {crumbs.map((crumb, idx) => (
        <span key={crumb.path}>
          {idx > 0 && <span className="breadcrumb-sep"> › </span>}
          {idx === crumbs.length - 1 ? (
            <span className="breadcrumb-current">{crumb.label}</span>
          ) : (
            <Link to={crumb.path} className="breadcrumb-link">
              {crumb.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  )
}

export default function Header() {
  const { user, logout } = useAuth()
  const [profileOpen, setProfileOpen] = useState(false)

  return (
    <header className="dm-header">
      <div className="dm-header-left">
        <Link to="/dashboard" className="dm-logo">
          Meridyan
        </Link>
        <Breadcrumb />
      </div>
      <div className="dm-header-right">
        <div className="dm-header-actions">
          {user?.role === 'dm' && (
            <Link to="/entities" className="dm-header-link">
              Entidades
            </Link>
          )}
          <div className="dm-profile-wrap">
            <button
              className="dm-profile-trigger"
              onClick={() => setProfileOpen(!profileOpen)}
              aria-expanded={profileOpen}
              aria-haspopup="true"
            >
              <span className="dm-profile-email">{user?.email}</span>
              <span className="dm-profile-role">({user?.role})</span>
            </button>
            {profileOpen && (
              <>
                <div
                  className="dm-profile-backdrop"
                  onClick={() => setProfileOpen(false)}
                  aria-hidden="true"
                />
                <div className="dm-profile-dropdown">
                  <span className="dm-profile-dropdown-email">{user?.email}</span>
                  <span className="dm-profile-dropdown-role">{user?.role === 'dm' ? 'DM' : 'Jugador'}</span>
                  <Button variant="secondary" onClick={logout} style={{ marginTop: 'var(--space-2)' }}>
                    Salir
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
