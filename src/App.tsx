import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import AppLayout from './components/layout/AppLayout'
import Login from './pages/Login'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Campaign from './pages/Campaign'
import CharacterSheet from './pages/CharacterSheet'
import CharacterNew from './pages/CharacterNew'
import Combat from './pages/Combat'
import Rolls from './pages/Rolls'
import Entities from './pages/Entities'
import Rules from './pages/Rules'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="loading">Cargando...</div>
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Navigate to="/login" replace />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/campaign/:id" element={<Campaign />} />
        <Route path="/campaign/:campaignId/character/new" element={<CharacterNew />} />
        <Route path="/campaign/:campaignId/character/:characterId" element={<CharacterSheet />} />
        <Route path="/campaign/:campaignId/combat/:combatId" element={<Combat />} />
        <Route path="/campaign/:campaignId/rolls" element={<Rolls />} />
        <Route path="/entities" element={<Entities />} />
        <Route path="/rules" element={<Rules />} />
      </Route>
    </Routes>
  )
}
