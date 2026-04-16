import { API_BASE_URL } from '../config'

export default function BackendPage({ apiUp }) {
  return (
    <section className="card page-padding">
      <h2 className="section-title">Conexión al backend</h2>
      <p>
        URL API: <strong>{API_BASE_URL}</strong>
      </p>
      <p className={apiUp ? 'ok-text' : 'error-text'}>
        Estado actual: {apiUp ? 'Disponible' : 'No disponible'}
      </p>
      <p className="muted">El estado se calcula al cargar usuarios y roles y con un ping a /docs.</p>
    </section>
  )
}
