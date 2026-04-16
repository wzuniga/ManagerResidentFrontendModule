import { useEffect, useState } from 'react'
import { deleteNotification, getNotifications, resolveNotification } from '../services/notificationsApi'

function formatDate(iso) {
  if (!iso) return 'â€”'
  return new Date(iso).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })
}

const TYPE_LABELS = {
  password_reset_request: 'ðŸ”‘ Cambio de contraseÃ±a',
  incident_report: 'ðŸš¨ Incidencia',
}

function ImageGalleryModal({ images, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content inc-gallery-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Fotos de la incidencia</h2>
          <button className="modal-close" type="button" onClick={onClose}>âœ•</button>
        </div>
        <div className="inc-gallery">
          {images.map((img, i) => (
            <img key={i} src={img} alt={`Foto ${i + 1}`} className="inc-gallery-img" />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function NotificationsPage({ token }) {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [resolvingId, setResolvingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [success, setSuccess] = useState('')
  const [viewingImages, setViewingImages] = useState(null)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const data = await getNotifications(token)
      setNotifications(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [token]) // eslint-disable-line

  async function handleResolve(id) {
    setResolvingId(id)
    try {
      const updated = await resolveNotification(token, id)
      setNotifications((prev) => prev.map((n) => (n.id === updated.id ? updated : n)))
      flash('NotificaciÃ³n marcada como resuelta.')
    } catch (e) {
      setError(e.message)
    } finally {
      setResolvingId(null)
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Â¿Eliminar esta notificaciÃ³n? Esta acciÃ³n no se puede deshacer.')) return
    setDeletingId(id)
    try {
      await deleteNotification(token, id)
      setNotifications((prev) => prev.filter((n) => n.id !== id))
      flash('NotificaciÃ³n eliminada.')
    } catch (e) {
      setError(e.message)
    } finally {
      setDeletingId(null)
    }
  }

  function flash(msg) { setSuccess(msg); setTimeout(() => setSuccess(''), 4000) }

  const incidentsPending  = notifications.filter((n) => n.type === 'incident_report' && !n.resolved_at)
  const incidentsResolved = notifications.filter((n) => n.type === 'incident_report' && n.resolved_at)
  const passwordPending   = notifications.filter((n) => n.type === 'password_reset_request' && !n.resolved_at)
  const passwordResolved  = notifications.filter((n) => n.type === 'password_reset_request' && n.resolved_at)
  const allResolved       = [...incidentsResolved, ...passwordResolved].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

  return (
    <section className='page-padding'>
      <div className="card notifications-header">
        <div>
          <h1 className="billing-page-title">Notificaciones</h1>
          <p className="billing-page-subtitle">Incidencias reportadas y solicitudes del sistema.</p>
        </div>
        <button className="btn-outline" onClick={load} type="button" disabled={loading}>
          {loading ? 'Cargando...' : 'â†º Actualizar'}
        </button>
      </div>

      {error && <div className="billing-alert billing-alert-error">{error}</div>}
      {success && <div className="billing-alert billing-alert-success">{success}</div>}

      {viewingImages && (
        <ImageGalleryModal images={viewingImages} onClose={() => setViewingImages(null)} />
      )}

      {/* â”€â”€ Incidencias pendientes â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="notifications-section-header">
          <h2 className="section-title">
            Incidencias reportadas
            {incidentsPending.length > 0 && (
              <span className="billing-badge badge-pending" style={{ marginLeft: '0.5rem' }}>{incidentsPending.length}</span>
            )}
          </h2>
        </div>
        {incidentsPending.length === 0 ? (
          <p className="muted" style={{ padding: '1rem' }}>Sin incidencias pendientes.</p>
        ) : (
          <div className="billing-table-wrap">
            <table className="billing-table">
              <thead>
                <tr>
                  <th>Residente</th>
                  <th>Edif. / Depto</th>
                  <th>DescripciÃ³n</th>
                  <th>Fotos</th>
                  <th>Fecha</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {incidentsPending.map((n) => (
                  <tr key={n.id} className={n.seen_at ? '' : 'notifications-row-unseen'}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{n.user_name || <span className="muted">â€”</span>}</div>
                      <div className="muted" style={{ fontSize: '0.75rem' }}>{n.user_email}</div>
                    </td>
                    <td>
                      {n.reporter_building || n.reporter_apartment ? (
                        <span>
                          {n.reporter_building && <span className="billing-badge badge-partial" style={{ marginRight: 4 }}>{n.reporter_building}</span>}
                          {n.reporter_apartment}
                        </span>
                      ) : <span className="muted">â€”</span>}
                    </td>
                    <td style={{ maxWidth: '240px', wordBreak: 'break-word' }}>{n.message || 'â€”'}</td>
                    <td>
                      {n.images && n.images.length > 0 ? (
                        <button className="btn-sm btn-outline" type="button" onClick={() => setViewingImages(n.images)}>
                          ðŸ–¼ {n.images.length} foto{n.images.length !== 1 ? 's' : ''}
                        </button>
                      ) : <span className="muted">â€”</span>}
                    </td>
                    <td className="muted">{formatDate(n.created_at)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        <button
                          className="btn-sm btn-primary"
                          type="button"
                          onClick={() => handleResolve(n.id)}
                          disabled={resolvingId === n.id}
                        >
                          {resolvingId === n.id ? '...' : 'âœ“ Atender'}
                        </button>
                        <button
                          className="btn-sm btn-danger"
                          type="button"
                          onClick={() => handleDelete(n.id)}
                          disabled={deletingId === n.id}
                        >
                          {deletingId === n.id ? '...' : 'ðŸ—‘'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* â”€â”€ Solicitudes de contraseÃ±a â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="notifications-section-header">
          <h2 className="section-title">
            Solicitudes de contraseÃ±a
            {passwordPending.length > 0 && (
              <span className="billing-badge badge-pending" style={{ marginLeft: '0.5rem' }}>{passwordPending.length}</span>
            )}
          </h2>
        </div>
        {passwordPending.length === 0 ? (
          <p className="muted" style={{ padding: '1rem' }}>Sin solicitudes pendientes.</p>
        ) : (
          <div className="billing-table-wrap">
            <table className="billing-table">
              <thead>
                <tr>
                  <th>Usuario</th><th>Email</th><th>Mensaje</th><th>Recibida</th><th>Vista</th><th>AcciÃ³n</th>
                </tr>
              </thead>
              <tbody>
                {passwordPending.map((n) => (
                  <tr key={n.id} className={n.seen_at ? '' : 'notifications-row-unseen'}>
                    <td>{n.user_name || <span className="muted">Desconocido</span>}</td>
                    <td>{n.user_email}</td>
                    <td style={{ maxWidth: '260px', wordBreak: 'break-word' }}>{n.message || 'â€”'}</td>
                    <td className="muted">{formatDate(n.created_at)}</td>
                    <td className="muted">{n.seen_at ? formatDate(n.seen_at) : <span className="billing-badge badge-pending">No vista</span>}</td>
                    <td>
                      <button
                        className="btn-sm btn-primary"
                        type="button"
                        onClick={() => handleResolve(n.id)}
                        disabled={resolvingId === n.id}
                      >
                        {resolvingId === n.id ? '...' : 'âœ“ Resolver'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* â”€â”€ Resueltas / Atendidas â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {allResolved.length > 0 && (
        <div className="card">
          <h2 className="section-title">
            Resueltas / Atendidas
            <span className="billing-badge badge-paid" style={{ marginLeft: '0.5rem' }}>{allResolved.length}</span>
          </h2>
          <div className="billing-table-wrap">
            <table className="billing-table">
              <thead>
                <tr>
                  <th>Tipo</th><th>Usuario</th><th>Email</th><th>Edif./Depto</th><th>DescripciÃ³n</th><th>Recibida</th><th>Resuelta</th><th>Fotos</th>
                </tr>
              </thead>
              <tbody>
                {allResolved.map((n) => (
                  <tr key={n.id} style={{ opacity: 0.65 }}>
                    <td><span className="billing-badge badge-paid">{TYPE_LABELS[n.type] || n.type}</span></td>
                    <td>{n.user_name || <span className="muted">â€”</span>}</td>
                    <td>{n.user_email}</td>
                    <td className="muted">
                      {n.reporter_building || n.reporter_apartment
                        ? `${n.reporter_building || ''} Â· ${n.reporter_apartment || ''}`.trim()
                        : 'â€”'}
                    </td>
                    <td style={{ maxWidth: '200px', wordBreak: 'break-word' }}>{n.message || 'â€”'}</td>
                    <td className="muted">{formatDate(n.created_at)}</td>
                    <td className="muted">{formatDate(n.resolved_at)}</td>
                    <td>
                      {n.images && n.images.length > 0 ? (
                        <button
                          className="btn-sm btn-outline"
                          type="button"
                          style={{ opacity: 1 }}
                          onClick={() => setViewingImages(n.images)}
                        >
                          ðŸ–¼ {n.images.length}
                        </button>
                      ) : <span className="muted">â€”</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
