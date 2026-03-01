import { useAuth } from '../../context/AuthContext'
import DMLayout from './DMLayout'
import PlayerLayout from './PlayerLayout'

export default function AppLayout() {
  const { user } = useAuth()
  return user?.role === 'dm' ? (
    <DMLayout />
  ) : (
    <PlayerLayout />
  )
}
