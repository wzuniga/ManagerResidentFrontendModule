import { useEffect, useState } from 'react'
import RichEditor from '../components/editor/RichEditor'
import {
  createAnnouncement,
  deleteAnnouncement,
  getAllAnnouncements,
  updateAnnouncement,
} from '../services/announcementsApi'

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })
}

// ── Modal de crear / editar ──────────────────────────────────────────────────
function AnnouncementModal({ token, initial, onClose, onSaved }) {
  const isEdit = Boolean(initial?.id)
  const [title, setTitle] = useState(initial?.title || '')
  const [content, setContent] = useState(initial?.content || '')
  const [tab, setTab] = useState('edit') // 'edit' | 'preview'
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSave(targetStatus) {
    if (!title.trim()) { setError('El título es obligatorio.'); return }
    setSaving(true); setError('')
    try {
      const payload = { title: title.trim(), content, status: targetStatus }
      const saved = isEdit
        ? await updateAnnouncement(token, initial.id, payload)
        : await createAnnouncement(token, payload)
      onSaved(saved)
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="billing-modal-overlay" onClick={onClose}>
      <div className="billing-modal ann-modal" onClick={(e) => e.stopPropagation()}>
        <div className="billing-modal-header">
          <h2>{isEdit ? 'Editar anuncio' : 'Nuevo anuncio'}</h2>
          <button className="billing-modal-close" onClick={onClose} type="button" disabled={saving}>✕</button>
        </div>
        <div className="billing-modal-body ann-modal-body">
          {/* Title */}
          <label className="billing-field">
            <span>Título</span>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título del anuncio"
              maxLength={255}
              required
            />
          </label>

          {/* Edit / Preview tabs */}
          <div className="billing-tabs" style={{ marginTop: '0.75rem' }}>
            <button
              type="button"
              className={`billing-tab${tab === 'edit' ? ' billing-tab-active' : ''}`}
              onClick={() => setTab('edit')}
            >
              ✏️ Editar
            </button>
            <button
              type="button"
              className={`billing-tab${tab === 'preview' ? ' billing-tab-active' : ''}`}
              onClick={() => setTab('preview')}
            >
              👁 Vista previa
            </button>
          </div>

          {tab === 'edit' ? (
            <div style={{ marginTop: '0.5rem' }}>
              <RichEditor value={content} onChange={setContent} />
            </div>
          ) : (
            <div
              className="ann-preview-box"
              dangerouslySetInnerHTML={{ __html: content || '<p><em>Sin contenido aún.</em></p>' }}
            />
          )}

          {error && <div className="billing-alert billing-alert-error">{error}</div>}
        </div>

        <div className="billing-modal-footer ann-modal-footer">
          <button type="button" className="btn-outline" onClick={onClose} disabled={saving}>Cancelar</button>
          <button type="button" className="btn-outline" onClick={() => handleSave('draft')} disabled={saving}>
            {saving ? '...' : '💾 Guardar borrador'}
          </button>
          <button type="button" className="btn-primary" onClick={() => handleSave('published')} disabled={saving}>
            {saving ? '...' : '📢 Publicar'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Página principal admin ───────────────────────────────────────────────────
export default function AnnouncementsAdminPage({ token }) {
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modal, setModal] = useState(null)          // null | 'create' | {id, title, ...}
  const [deletingId, setDeletingId] = useState(null)

  async function load() {
    setLoading(true); setError('')
    try { setAnnouncements(await getAllAnnouncements(token)) }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [token])

  function flash(msg) { setSuccess(msg); setTimeout(() => setSuccess(''), 4500) }

  function handleSaved(saved) {
    setAnnouncements((prev) => {
      const exists = prev.find((a) => a.id === saved.id)
      return exists ? prev.map((a) => (a.id === saved.id ? saved : a)) : [saved, ...prev]
    })
    setModal(null)
    flash(saved.status === 'published' ? 'Anuncio publicado.' : 'Borrador guardado.')
  }

  async function handleDelete(a) {
    if (!window.confirm(`¿Eliminar "${a.title}"?`)) return
    setDeletingId(a.id)
    try {
      await deleteAnnouncement(token, a.id)
      setAnnouncements((prev) => prev.filter((x) => x.id !== a.id))
      flash('Anuncio eliminado.')
    } catch (e) { setError(e.message) }
    finally { setDeletingId(null) }
  }

  async function handleToggleStatus(a) {
    const newStatus = a.status === 'published' ? 'draft' : 'published'
    try {
      const updated = await updateAnnouncement(token, a.id, { status: newStatus })
      setAnnouncements((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
      flash(newStatus === 'published' ? 'Anuncio publicado.' : 'Anuncio despublicado.')
    } catch (e) { setError(e.message) }
  }

  return (
    <section className='page-padding'>
      <div className="card billing-page-header">
        <div>
          <h1 className="billing-page-title">Anuncios</h1>
          <p className="billing-page-subtitle">Gestión de comunicados para residentes.</p>
        </div>
        <button className="btn-primary" type="button" onClick={() => setModal('create')}>
          + Nuevo anuncio
        </button>
      </div>

      {error && <div className="billing-alert billing-alert-error">{error}</div>}
      {success && <div className="billing-alert billing-alert-success">{success}</div>}

      <div className="card">
        {loading ? (
          <p className="muted" style={{ padding: '1rem' }}>Cargando...</p>
        ) : announcements.length === 0 ? (
          <p className="muted" style={{ padding: '1rem' }}>Sin anuncios aún. Crea el primero.</p>
        ) : (
          <div className="billing-table-wrap">
            <table className="billing-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Título</th>
                  <th>Estado</th>
                  <th>Autor</th>
                  <th>Fecha</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {announcements.map((a) => (
                  <tr key={a.id}>
                    <td className="muted">{a.id}</td>
                    <td style={{ maxWidth: '280px', wordBreak: 'break-word' }}>{a.title}</td>
                    <td>
                      <span className={`billing-badge ${a.status === 'published' ? 'badge-paid' : 'badge-pending'}`}>
                        {a.status === 'published' ? '📢 Publicado' : '📝 Borrador'}
                      </span>
                    </td>
                    <td className="muted">{a.author_name || '—'}</td>
                    <td className="muted">{formatDate(a.created_at)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button className="btn-sm btn-outline" onClick={() => setModal(a)} type="button">✏️ Editar</button>
                        <button
                          className={`btn-sm ${a.status === 'published' ? 'btn-outline' : 'btn-primary'}`}
                          onClick={() => handleToggleStatus(a)}
                          type="button"
                        >
                          {a.status === 'published' ? '⏸ Despublicar' : '📢 Publicar'}
                        </button>
                        <button
                          className="btn-sm btn-danger"
                          onClick={() => handleDelete(a)}
                          type="button"
                          disabled={deletingId === a.id}
                        >
                          {deletingId === a.id ? '...' : '🗑 Eliminar'}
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

      {(modal === 'create' || (modal && modal.id)) && (
        <AnnouncementModal
          token={token}
          initial={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}
    </section>
  )
}
