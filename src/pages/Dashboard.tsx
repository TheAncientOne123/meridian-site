import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { json } from '../lib/api'
import CampaignCard, { type CampaignCardData } from '../components/campaigns/CampaignCard'
import RecentActivity from '../components/activity/RecentActivity'
import CreatePlayerModal from '../components/players/CreatePlayerModal'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import Input from '../components/ui/Input'

interface Campaign extends CampaignCardData {
  dmUserId?: string
  updatedAt?: string
}

interface ActivityData {
  rolls: Array<{
    id: string
    campaignId: string
    campaignName?: string
    createdAt: string
    context?: string | null
    rollData?: { type?: string; result?: number; natural?: number }
  }>
  combats: Array<{
    id: string
    campaignId: string
    campaignName?: string
    status: string
    updatedAt: string
  }>
}

export default function Dashboard() {
  const { user, token } = useAuth()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [activity, setActivity] = useState<ActivityData | null>(null)
  const [inviteCode, setInviteCode] = useState('')
  const [joinError, setJoinError] = useState('')
  const [createPlayerModalOpen, setCreatePlayerModalOpen] = useState(false)
  const [players, setPlayers] = useState<Array<{ id: string; email: string; name?: string | null; updatedAt: string }>>([])
  const [toast, setToast] = useState<string | null>(null)

  const fetchCampaigns = () => {
    if (!token) return
    json<Campaign[]>('/campaigns', { token }).then(setCampaigns).catch(console.error)
  }

  const fetchActivity = () => {
    if (!token || user?.role !== 'dm') return
    json<ActivityData>('/campaigns/activity', { token }).then(setActivity).catch(console.error)
  }

  const fetchPlayers = () => {
    if (!token || user?.role !== 'dm') return
    json<Array<{ id: string; email: string; name?: string | null; updatedAt: string }>>('/users', { token })
      .then(setPlayers)
      .catch(console.error)
  }

  useEffect(() => {
    fetchCampaigns()
  }, [token])

  useEffect(() => {
    fetchActivity()
  }, [token, user?.role])

  useEffect(() => {
    fetchPlayers()
  }, [token, user?.role])

  useEffect(() => {
    if (createPlayerModalOpen && user?.role === 'dm') fetchPlayers()
  }, [createPlayerModalOpen])

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault()
    setJoinError('')
    try {
      await json('/campaigns/join', {
        method: 'POST',
        token: token ?? undefined,
        body: JSON.stringify({ inviteCode }),
      })
      fetchCampaigns()
      setInviteCode('')
      setToast('Te uniste a la campaña')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Código inválido')
    }
  }

  async function handleCreatePlayer(data: { email: string; password: string; name?: string }) {
    await json('/users', {
      method: 'POST',
      token: token ?? undefined,
      body: JSON.stringify(data),
    })
    setToast(`Jugador creado: ${data.email}. Comparte las credenciales.`)
    setTimeout(() => setToast(null), 4000)
  }

  async function handleCreateCampaign() {
    const name = prompt('Nombre de la campaña')
    if (!name) return
    try {
      await json('/campaigns', {
        method: 'POST',
        token: token ?? undefined,
        body: JSON.stringify({ name }),
      })
      fetchCampaigns()
      setToast('Campaña creada')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error')
    }
  }

  const dmCampaigns = user?.role === 'dm'
    ? campaigns
    : campaigns.map((c) => ({
        ...c,
        playerCount: (c as Campaign).playerCount ?? 0,
        sessionCount: (c as Campaign).sessionCount ?? 0,
        lastActivityAt: (c as Campaign).lastActivityAt ?? new Date().toISOString(),
        activeCombatId: (c as Campaign).activeCombatId ?? null,
      }))

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        {user?.role === 'dm' && (
          <div className="dashboard-actions">
            <Button variant="ghost" onClick={() => setCreatePlayerModalOpen(true)}>
              + Crear jugador
            </Button>
            <Button variant="primary" onClick={handleCreateCampaign}>
              + Crear campaña
            </Button>
          </div>
        )}
      </div>

      {user?.role === 'player' && (
        <Card className="join-campaign-card">
          <h3>Unirse a campaña</h3>
          <form onSubmit={handleJoin}>
            {joinError && <p className="form-error">{joinError}</p>}
            <div className="join-form-row">
              <Input
                placeholder="Código de invitación"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
              />
              <Button type="submit">Unirse</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="dashboard-grid">
        <section className="dashboard-campaigns">
          <h2>Mis campañas</h2>
          {dmCampaigns.length === 0 ? (
            <p className="empty-state">No tienes campañas. Crea una para comenzar.</p>
          ) : (
            <div className="campaign-cards-grid">
              {dmCampaigns.map((c) => (
                <CampaignCard key={c.id} campaign={c} />
              ))}
            </div>
          )}
        </section>
        {user?.role === 'dm' && (
          <aside className="dashboard-sidebar">
            <RecentActivity
              rolls={activity?.rolls ?? []}
              combats={activity?.combats ?? []}
            />
          </aside>
        )}
      </div>

      {user?.role === 'dm' && (
        <CreatePlayerModal
          isOpen={createPlayerModalOpen}
          onClose={() => setCreatePlayerModalOpen(false)}
          onSuccess={() => { fetchCampaigns(); fetchPlayers(); }}
          createPlayer={handleCreatePlayer}
          players={players}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
