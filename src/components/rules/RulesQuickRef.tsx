import { meridian } from '../../lib/meridian'

interface RulesQuickRefProps {
  onClose?: () => void
}

function modifierRows(): [number, number][] {
  const rows: [number, number][] = []
  for (const row of meridian.attributeModifiers) {
    for (let v = row.min; v <= row.max; v++) {
      rows.push([v, row.modifier])
    }
  }
  return rows
}

export default function RulesQuickRef({ onClose }: RulesQuickRefProps) {
  return (
    <div className="rules-quickref">
      {onClose && (
        <div className="rules-quickref-header">
          <h2>Reglas rápidas</h2>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cerrar
          </button>
        </div>
      )}
      <div className="rules-quickref-content">
        <section>
          <h3>Modificadores de atributo</h3>
          <table className="rules-table">
            <thead>
              <tr>
                <th>Valor</th>
                <th>Modificador</th>
              </tr>
            </thead>
            <tbody>
              {modifierRows().map(([val, mod]) => (
                <tr key={val}>
                  <td>{val}</td>
                  <td>{mod >= 0 ? `+${mod}` : mod}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h3>Resolver acciones</h3>
          <p>1d20 + habilidad/atributo. 11+ suele ser éxito. El DM puede ajustar (14+, 17+) según dificultad.</p>
        </section>

        <section>
          <h3>Combate</h3>
          <p>Orden por DES (mayor primero). ATQ vs DEF: si 1d20 + ATQ ≥ DEF, acierto. Daño = arma + modificadores.</p>
        </section>

        <section>
          <h3>Pifias y Críticos</h3>
          <ul>
            <li><strong>Pifia (1 natural):</strong> Desequilibrado. Ataques contra él con ventaja hasta su próximo turno.</li>
            <li><strong>Crítico (20 natural):</strong> El atacante propone consecuencia especial. Siempre se puede elegir daño máximo +1.</li>
          </ul>
        </section>

        <section>
          <h3>Ventaja y Desventaja</h3>
          <p>2d20. Ventaja = mayor. Desventaja = menor.</p>
        </section>

        <section>
          <h3>Rol Emfatizado</h3>
          <p>2d20, se elige el resultado más lejano a 10 (extremos). Para acciones espectaculares.</p>
        </section>

        <section>
          <h3>Instintos</h3>
          <table className="rules-table">
            <thead>
              <tr>
                <th>Atributo</th>
                <th>Ejemplo</th>
              </tr>
            </thead>
            <tbody>
              {meridian.instintos.map((i) => (
                <tr key={i.attr}><td>{i.attr}</td><td>{i.examples}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h3>Armaduras</h3>
          <table className="rules-table">
            <thead>
              <tr><th>Armadura</th><th>Defensa</th><th>Coste MOV</th></tr>
            </thead>
            <tbody>
              {meridian.equipment.armor.map((a) => (
                <tr key={a.id}><td>{a.name}</td><td>{a.defense}</td><td>{a.movCost}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h3>MOV por raza</h3>
          <table className="rules-table">
            <tbody>
              {meridian.races.map((r) => (
                <tr key={r.id}><td>{r.name}</td><td>{meridian.movByRace[r.id] ?? r.movBase}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  )
}
