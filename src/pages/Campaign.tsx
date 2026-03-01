import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { json } from '../lib/api'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'

interface CampaignData {
  id: string
  name: string
  inviteCode?: string | null
  dmUserId: string
}

interface Character {
  id: string
  userId: string
  sheet: {
    name?: string
    combat?: { pv?: number; pvMax?: number; atq?: number; def?: number; mov?: number }
    attributes?: { DES?: number }
  }
}

interface Member {
  userId: string
  joinedAt: string
  user?: { id: string; email: string; name?: string | null }
}

interface Combat {
  id: string
  status: string
}

interface Session {
  id: string
  title: string
  updatedAt: string
}

export default function Campaign() {
  const { id } = useParams()
  const { user, token } = useAuth()
  const [campaign, setCampaign] = useState<CampaignData | null>(null)
  const [characters, setCharacters] = useState<Character[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [combats, setCombats] = useState<Combat[]>([])
  const [sessions, setSessions] = useState<Session[]>([])

  useEffect(() => {
    if (!token || !id) return
    json<CampaignData>(`/campaigns/${id}`, { token }).then(setCampaign).catch(console.error)
    json<Character[]>(`/characters/campaign/${id}`, { token }).then(setCharacters).catch(console.error)
    json<Combat[]>(`/combat/campaign/${id}`, { token }).then(setCombats).catch(console.error)
    json<Member[]>(`/campaigns/${id}/members`, { token }).then(setMembers).catch(console.error)
    json<Session[]>(`/campaigns/${id}/sessions`, { token }).then(setSessions).catch(() => setSessions([]))
  }, [token, id])

  async function handleNewCombat() {
    if (!token || !id) return
    const participants = characters.map((c, i) => {
      const comb = c.sheet?.combat
      const attrs = c.sheet?.attributes
      const pv = comb?.pvMax ?? comb?.pv ?? 10
      const init = attrs?.DES ?? 10
      const mov = comb?.mov ?? 6
      return {
        characterId: c.id,
        name: c.sheet?.name ?? `Personaje ${i + 1}`,
        type: 'player' as const,
        statblock: {
          pv: comb?.pv ?? pv,
          pvMax: pv,
          atq: comb?.atq ?? 0,
          def: comb?.def ?? 10,
          initiative: init,
          mov,
          states: [] as string[],
        },
      }
    })
    try {
      const combat = await json<{ id: string }>('/combat', {
        method: 'POST',
        token,
        body: JSON.stringify({ campaignId: id, participants }),
      })
      window.location.href = `/campaign/${id}/combat/${combat.id}`
    } catch {
      const combat = await json<{ id: string }>('/combat', {
        method: 'POST',
        token,
        body: JSON.stringify({ campaignId: id }),
      })
      window.location.href = `/campaign/${id}/combat/${combat.id}`
    }
  }

  if (!campaign) return <div className="loading">Cargando...</div>

  const isDm = campaign.dmUserId === user?.id
  const activeCombats = combats.filter((c) => c.status === 'active')
  const lastSession = sessions.length > 0 ? sessions[0] : null
  const characterByUser = new Map(characters.map((c) => [c.userId, c]))

  return (
    <div className="campaign-overview">
      <header className="campaign-overview-header">
        <div>
          <h1>{campaign.name}</h1>
          {campaign.inviteCode && (
            <p className="campaign-invite-code">
              Código invitación: <code>{campaign.inviteCode}</code>
            </p>
          )}
        </div>
      </header>

      <div className="campaign-overview-grid">
        <section className="campaign-section">
          <h2>Estado</h2>
          <Card className="campaign-status-card">
            <div className="campaign-status-row">
              <span>{members.length} jugador{members.length !== 1 ? 'es' : ''}</span>
              <span>{characters.length} personaje{characters.length !== 1 ? 's' : ''}</span>
              <span>{sessions.length} sesión{sessions.length !== 1 ? 'es' : ''}</span>
            </div>
          </Card>
        </section>

        {activeCombats.length > 0 && (
          <section className="campaign-section campaign-section--combat">
            <h2>Combate activo</h2>
            <Card variant="state" className="campaign-combat-card">
              <div className="campaign-combat-content">
                <Badge variant="combat">En curso</Badge>
                <p>Hay un combate en curso. Entra para gestionarlo.</p>
                <div className="campaign-combat-actions">
                  {activeCombats.map((c) => (
                    <Button key={c.id} variant="primary" to={`/campaign/${id}/combat/${c.id}`}>
                      Ir al combate
                    </Button>
                  ))}
                  {isDm && (
                    <Button variant="secondary" onClick={handleNewCombat}>
                      Nuevo combate
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          </section>
        )}

        {activeCombats.length === 0 && isDm && (
          <section className="campaign-section">
            <h2>Combate</h2>
            <Card>
              <p className="campaign-section-desc">Inicia un combate para gestionar turnos y daño.</p>
              <Button variant="primary" onClick={handleNewCombat}>
                Iniciar combate
              </Button>
            </Card>
          </section>
        )}

        <section className="campaign-section">
          <h2>Jugadores</h2>
          {members.length === 0 ? (
            <Card>
              <p className="campaign-empty">No hay jugadores en esta campaña.</p>
              <p className="campaign-section-desc">Comparte el código de invitación para que se unan.</p>
            </Card>
          ) : (
            <div className="campaign-players-grid">
              {members.map((m) => {
                const char = characterByUser.get(m.userId)
                const userInfo = m.user
                return (
                  <Card key={m.userId} className="campaign-player-card">
                    <div className="campaign-player-name">{userInfo?.name || userInfo?.email || 'Jugador'}</div>
                    <div className="campaign-player-email">{userInfo?.email}</div>
                    {char && (
                      <Link to={`/campaign/${id}/character/${char.id}`} className="campaign-player-character">
                        {char.sheet?.name ?? 'Personaje sin nombre'}
                      </Link>
                    )}
                  </Card>
                )
              })}
            </div>
          )}
        </section>

        {lastSession && (
          <section className="campaign-section">
            <h2>Última sesión</h2>
            <Card>
              <h3 className="campaign-session-title">{lastSession.title}</h3>
              <p className="campaign-session-date">
                {new Date(lastSession.updatedAt).toLocaleDateString()}
              </p>
            </Card>
          </section>
        )}

        <section className="campaign-section">
          <h2>Acciones rápidas</h2>
          <div className="campaign-actions">
            <Button variant="secondary" to={`/campaign/${id}/character/new`}>
              Nuevo personaje
            </Button>
            <Button variant="secondary" to={`/campaign/${id}/rolls`}>
              Ver tiradas
            </Button>
          </div>
        </section>
      </div>
    </div>
  )
}
