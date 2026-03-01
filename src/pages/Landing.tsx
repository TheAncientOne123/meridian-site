import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { races, classes, factions } from '../lib/meridian'

export default function Landing() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard', { replace: true })
    }
  }, [user, loading, navigate])

  if (loading) {
    return (
      <div className="loading">
        Cargando...
      </div>
    )
  }

  if (user) {
    return null
  }

  return (
    <div className="landing">
      <header className="landing-header">
        <h1 className="landing-logo">Meridyan</h1>
        <nav className="landing-nav">
          <Link to="/login" className="btn btn--primary">
            Acceder a la campaña
          </Link>
        </nav>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <h2 className="landing-hero-title">
            Un mundo donde la fantasía y la realidad se entrelazan
          </h2>
          <p className="landing-hero-text">
            Bienvenidos a Meridyan, un mundo de incontables colores y posibilidades.
            Aquí, cada paso puede llevar a un descubrimiento y cada amanecer promete
            nuevas aventuras. Las historias de valentía y traición se cuentan con
            la misma naturalidad que se respira el aire, y la magia es tan común
            como el viento que susurra a través de los árboles.
          </p>
          <p className="landing-hero-text">
            Las distintas razas y culturas conviven, colisionan y se entrecruzan
            en una danza de alianzas y conflictos. Desde las alturas celestiales
            hasta las profundidades enigmáticas, las tierras de Meridyan aguardan
            por aquellos dispuestos a explorar sus secretos y forjar su propio camino.
          </p>
        </section>

        <section className="landing-section">
          <h3 className="landing-section-title">Razas</h3>
          <p className="landing-section-desc">
            Siete razas con años de historia, tradiciones, ventajas y desventajas.
          </p>
          <div className="landing-pills">
            {races.map((r) => (
              <span key={r.id} className="landing-pill">{r.name}</span>
            ))}
          </div>
        </section>

        <section className="landing-section">
          <h3 className="landing-section-title">Clases</h3>
          <p className="landing-section-desc">
            Guerreros, ladrones, bardos, hechiceros y más. Cada una con talentos únicos.
          </p>
          <div className="landing-pills">
            {classes.map((c) => (
              <span key={c.id} className="landing-pill">{c.name}</span>
            ))}
          </div>
        </section>

        <section className="landing-section">
          <h3 className="landing-section-title">Facciones</h3>
          <p className="landing-section-desc">
            Reino del Sol, Legión Arbórea, Las Sombras y otras fuerzas que moldean el mundo.
          </p>
          <div className="landing-pills">
            {factions.map((f) => (
              <span key={f.id} className="landing-pill">{f.name}</span>
            ))}
          </div>
        </section>

        <section className="landing-section">
          <h3 className="landing-section-title">Sistema de juego</h3>
          <p className="landing-section-desc">
            Basado en <strong>Vieja Escuela: Viejo Oeste</strong> — un sistema simple,
            dinámico y fácil de entender. La web maneja sesiones, personajes y lógica
            de juego para que jugadores y DM se enfoquen en la narrativa.
          </p>
        </section>

        <section className="landing-cta">
          <h3 className="landing-cta-title">¿Listo para aventurarte?</h3>
          <Link to="/login" className="btn btn--primary landing-cta-btn">
            Iniciar sesión
          </Link>
        </section>
      </main>

      <footer className="landing-footer">
        <p>Meridyan — Campaña de rol</p>
      </footer>
    </div>
  )
}
