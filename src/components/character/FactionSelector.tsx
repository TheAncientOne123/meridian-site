interface Faction {
  id: string
  name: string
  description: string | null
}

interface FactionSelectorProps {
  factions: Faction[]
  value: string
  onChange: (id: string) => void
}

export default function FactionSelector({ factions, value, onChange }: FactionSelectorProps) {
  return (
    <div className="faction-selector">
      <label className="input-label">Facción (opcional)</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-base"
        style={{ width: '100%', marginTop: 'var(--space-2)' }}
      >
        <option value="">Ninguna</option>
        {factions.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </select>
      {value && (
        <p className="faction-desc">
          {factions.find((f) => f.id === value)?.description}
        </p>
      )}
    </div>
  )
}
