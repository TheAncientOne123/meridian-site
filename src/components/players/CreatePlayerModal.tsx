import { useState } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Input from '../ui/Input'

interface Player {
  id: string
  email: string
  name?: string | null
  updatedAt: string
}

interface CreatePlayerModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  createPlayer: (data: { email: string; password: string; name?: string }) => Promise<void>
  players?: Player[]
}

export default function CreatePlayerModal({
  isOpen,
  onClose,
  onSuccess,
  createPlayer,
  players = [],
}: CreatePlayerModalProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await createPlayer({ email, password, name: name || undefined })
      onSuccess()
      setEmail('')
      setPassword('')
      setName('')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear jugador')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Crear jugador">
      <p className="modal-description">
        Crea una cuenta para tu jugador. Comparte el email y contraseña para que pueda iniciar sesión.
      </p>
      <form onSubmit={handleSubmit} className="create-player-form">
        {error && <p className="form-error">{error}</p>}
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jugador@ejemplo.com"
          required
        />
        <Input
          label="Contraseña (mín. 6 caracteres)"
          type="text"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Comparte esta contraseña con el jugador"
          required
          minLength={6}
        />
        <Input
          label="Nombre (opcional)"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre del personaje o jugador"
        />
        <div className="form-actions">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? 'Creando...' : 'Crear jugador'}
          </Button>
        </div>
      </form>
      {players.length > 0 && (
        <div className="players-list">
          <h4 className="players-list-title">Jugadores existentes</h4>
          <ul className="players-list-ul">
            {players.map((p) => (
              <li key={p.id} className="players-list-item">
                <span className="players-list-email">{p.email}</span>
                {p.name && <span className="players-list-name">{p.name}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  )
}
