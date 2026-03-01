import { Link } from 'react-router-dom'
import RulesQuickRef from '../components/rules/RulesQuickRef'

export default function RulesPage() {
  return (
    <div className="rules-page container">
      <Link to="/dashboard">← Dashboard</Link>
      <RulesQuickRef />
    </div>
  )
}
