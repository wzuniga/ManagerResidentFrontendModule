import { useEffect, useState } from 'react'
import { getPublishedAnnouncements } from '../services/announcementsApi'
import { createIncident, getPublicIncidents } from '../services/notificationsApi'

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })
}

// ── Announcement components ──────────────────────────────────────────────────

function AnnouncementCard({ a, onClick }) {
  return (
    <article className="ann-card" onClick={() => onClick(a)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onClick(a)}>
      <div className="ann-card-header">
        <h2 className="ann-card-title">{a.title}</h2>
        <span className="ann-card-date">{formatDate(a.created_at)}</span>
      </div>
      {a.author_name && <p className="ann-card-author">Por {a.author_name}</p>}
      <div className="ann-card-preview" dangerouslySetInnerHTML={{ __html: a.content }} />
      <div className="ann-card-footer">
        <span className="ann-card-read-more">Leer más →</span>
      </div>
    </article>
  )
}

function AnnouncementDetailModal({ a, onClose }) {
  return (
    <div className="billing-modal-overlay" onClick={onClose}>
      <div className="billing-modal ann-detail-modal" onClick={(e) => e.stopPropagation()}>
        <div className="billing-modal-header">
          <h2 style={{ fontSize: '1.1rem', lineHeight: 1.3, maxWidth: '90%' }}>{a.title}</h2>
          <button className="billing-modal-close" onClick={onClose} type="button">✕</button>
        </div>
        <div className="billing-modal-body ann-detail-body">
          <p className="ann-detail-meta">
            {a.author_name ? `Por ${a.author_name} · ` : ''}{formatDate(a.created_at)}
          </p>
          <div className="ann-detail-content" dangerouslySetInnerHTML={{ __html: a.content }} />
        </div>
      </div>
    </div>
  )
}

// ── Incident components ──────────────────────────────────────────────────────

function IncidentCard({ incident }) {
  const isAttended = Boolean(incident.resolved_at)
  return (
    <article className="inc-card">
      <div className="inc-card-top">
        <span className={`inc-status-badge ${isAttended ? 'inc-badge-attended' : 'inc-badge-open'}`}>
          {isAttended ? '✓ Atendida' : '⚠ Reportada'}
        </span>
        <span className="inc-card-date">{formatDate(incident.created_at)}</span>
      </div>
      <div className="inc-card-body">
        {(incident.reporter_building || incident.reporter_apartment) && (
          <p className="inc-card-location">
            Edif.&nbsp;<strong>{incident.reporter_building}</strong>
            {incident.reporter_apartment && <> &middot; Depto {incident.reporter_apartment}</>}
          </p>
        )}
        <p className="inc-reporter-name">{incident.user_name || 'Residente'}</p>
        <p className="inc-message">{incident.message || '—'}</p>
      </div>
      {isAttended && (
        <div className="inc-card-footer">
          <span className="muted">Atendida el {formatDate(incident.resolved_at)}</span>
        </div>
      )}
    </article>
  )
}

function IncidentReportModal({ token, me, onClose, onCreated }) {
  const [description, setDescription] = useState('')
  const [images, setImages] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useState(null)

  async function handleFileChange(e) {
    const files = Array.from(e.target.files).slice(0, 5 - images.length)
    for (const file of files) {
      const base64 = await new Promise((res, rej) => {
        const reader = new FileReader()
        reader.onload = () => res(reader.result)
        reader.onerror = rej
        reader.readAsDataURL(file)
      })
      setImages((prev) => [...prev, base64])
    }
    e.target.value = ''
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!description.trim()) return
    setSaving(true)
    setError('')
    try {
      const inc = await createIncident(token, {
        description: description.trim(),
        reporter_building: me?.building || null,
        reporter_apartment: me?.apartment || null,
        images,
      })
      onCreated(inc)
    } catch (ex) {
      setError(ex.message)
    } finally {
      setSaving(false)
    }
  }

  const canAddMore = images.length < 5

  return (
    <div className="billing-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="billing-modal inc-report-modal" onClick={(e) => e.stopPropagation()}>
        <div className="billing-modal-header">
          <h2>Reportar incidencia</h2>
          <button className="billing-modal-close" type="button" onClick={onClose}>✕</button>
        </div>
        <div className="billing-modal-body">
          <form onSubmit={handleSubmit} className="inc-form">
            {error && <div className="billing-alert billing-alert-error">{error}</div>}

            {(me?.building || me?.apartment) && (
              <div className="inc-user-info">
                <svg viewBox="0 0 24 24" fill="none" stroke="#405675" strokeWidth="2" width="15" height="15">
                  <path d="M3 9.5L12 4l9 5.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z" />
                  <path d="M9.5 21v-6h5v6" />
                </svg>
                <span>
                  {me.building && `Edificio ${me.building}`}
                  {me.building && me.apartment && ' · '}
                  {me.apartment && `Depto ${me.apartment}`}
                </span>
              </div>
            )}

            <label className="billing-field">
              <span>Descripción *</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={4}
                placeholder="Describe el problema con detalle..."
                autoFocus
              />
            </label>

            <div className="inc-upload-section">
              <p className="inc-upload-label">Fotos ({images.length}/5)</p>
              {canAddMore && (
                <label className="inc-upload-zone">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileChange}
                    className="inc-upload-input"
                  />
                  <span className="inc-upload-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="#405675" strokeWidth="1.8" width="32" height="32">
                      <rect x="3" y="3" width="18" height="18" rx="3" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                  </span>
                  <span className="inc-upload-text">Toca para agregar fotos</span>
                  <span className="inc-upload-sub">Cámara o galería · máx. {5 - images.length} más</span>
                </label>
              )}
              {images.length > 0 && (
                <div className="inc-thumbs">
                  {images.map((img, i) => (
                    <div key={i} className="inc-thumb-wrap">
                      <img src={img} alt={`Foto ${i + 1}`} className="inc-thumb" />
                      <button
                        type="button"
                        className="inc-thumb-remove"
                        onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))}
                        aria-label="Eliminar foto"
                      >✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="billing-modal-footer">
              <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={saving || !description.trim()}>
                {saving ? 'Enviando...' : 'Reportar'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

function IncidenciasTab({ incidents, loadingInc, token, onReport }) {
  const openCount = incidents.filter((i) => !i.resolved_at).length

  return (
    <div className="inc-tab">
      <div className="inc-tab-header">
        <div>
          <h2 className="inc-tab-title">Incidencias del condominio</h2>
          <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
            {openCount} pendiente{openCount !== 1 ? 's' : ''} · {incidents.length} total
          </p>
        </div>
        {token && (
          <button className="btn-primary" type="button" onClick={onReport}>+ Reportar</button>
        )}
      </div>
      {loadingInc ? (
        <p className="muted" style={{ padding: '2rem', textAlign: 'center' }}>Cargando incidencias...</p>
      ) : incidents.length === 0 ? (
        <div className="ann-empty">
          <div style={{ fontSize: 44 }}>✅</div>
          <p style={{ fontWeight: 600 }}>Sin incidencias reportadas</p>
          <p>Cuando se reporten problemas aparecerán aquí.</p>
        </div>
      ) : (
        <div className="inc-list">
          {incidents.map((inc) => <IncidentCard key={inc.id} incident={inc} />)}
        </div>
      )}
    </div>
  )
}

// ── Navigation items ─────────────────────────────────────────────────────────

const NAV_ITEMS = [
  {
    key: 'avisos',
    label: 'Avisos',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="#405675" strokeWidth="2" width="22" height="22">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    ),
  },
  {
    key: 'incidencias',
    label: 'Incidencias',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="#405675" strokeWidth="2" width="22" height="22">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
  },
]

// ── Side drawer ──────────────────────────────────────────────────────────────

function SideDrawer({ open, tab, setTab, onClose, onLogout, me, openIncidents }) {
  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  return (
    <>
      <div className={`rb-overlay${open ? ' rb-overlay-visible' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`rb-drawer${open ? ' rb-drawer-open' : ''}`} aria-label="Menú principal">
        <div className="rb-drawer-top">
          <div className="rb-drawer-brand">
            <svg viewBox="0 0 24 24" fill="none" stroke="#405675" strokeWidth="1.8" width="26" height="26">
              <path d="M3 9.5L12 4l9 5.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z" />
              <path d="M9.5 21v-6h5v6" />
            </svg>
            <span>Mi Condominio</span>
          </div>
          <button className="rb-drawer-close" onClick={onClose} aria-label="Cerrar menú" type="button">
            <svg viewBox="0 0 24 24" fill="none" stroke="#405675" strokeWidth="2.5" width="20" height="20">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {me && (
          <div className="rb-drawer-user">
            <div className="rb-drawer-avatar">
              {(me.name || me.email || 'U')[0].toUpperCase()}
            </div>
            <div className="rb-drawer-user-info">
              <p className="rb-drawer-user-name">{me.name || 'Residente'}</p>
              <p className="rb-drawer-user-email">{me.email}</p>
              {(me.building || me.apartment) && (
                <p className="rb-drawer-user-loc">
                  {me.building && `Edif. ${me.building}`}
                  {me.building && me.apartment && ' · '}
                  {me.apartment && `Depto ${me.apartment}`}
                </p>
              )}
            </div>
          </div>
        )}

        <nav className="rb-drawer-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`rb-nav-item${tab === item.key ? ' rb-nav-item-active' : ''}`}
              onClick={() => { setTab(item.key); onClose() }}
            >
              <span className="rb-nav-icon">{item.icon}</span>
              <span className="rb-nav-label">{item.label}</span>
              {item.key === 'incidencias' && openIncidents > 0 && (
                <span className="rb-nav-badge">{openIncidents}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="rb-drawer-footer">
          {onLogout && (
            <button type="button" className="rb-nav-logout" onClick={onLogout}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#405675" strokeWidth="2" width="20" height="20">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Cerrar sesión</span>
            </button>
          )}
        </div>
      </aside>
    </>
  )
}

// ── Main component ───────────────────────────────────────────────────────────

export default function ResidentBoardPage({ onLogout, token, me }) {
  const [tab, setTab] = useState('avisos')
  const [menuOpen, setMenuOpen] = useState(false)
  const [showIncidentForm, setShowIncidentForm] = useState(false)
  const [announcements, setAnnouncements] = useState([])
  const [incidents, setIncidents] = useState([])
  const [loadingAnn, setLoadingAnn] = useState(true)
  const [loadingInc, setLoadingInc] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    getPublishedAnnouncements()
      .then(setAnnouncements)
      .catch((e) => setError(e.message))
      .finally(() => setLoadingAnn(false))
    getPublicIncidents()
      .then(setIncidents)
      .catch(() => {})
      .finally(() => setLoadingInc(false))
  }, [])

  const openIncidents = incidents.filter((i) => !i.resolved_at).length

  return (
    <div className="rb-root">
      {/* Fixed top header */}
      <header className="rb-header">
        <div className="rb-header-inner">
          <div className="rb-header-brand">
            <svg viewBox="0 0 24 24" fill="none" stroke="#405675" strokeWidth="1.8" width="24" height="24">
              <path d="M3 9.5L12 4l9 5.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z" />
              <path d="M9.5 21v-6h5v6" />
            </svg>
            <span className="rb-header-title">Mi Condominio</span>
          </div>
          <button
            className="rb-hamburger"
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Abrir menú"
          >
            {openIncidents > 0 && <span className="rb-hamburger-dot" />}
            <svg viewBox="0 0 24 24" fill="none" stroke="#405675" strokeWidth="2.5" width="22" height="22">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </header>

      {/* Side drawer */}
      <SideDrawer
        open={menuOpen}
        tab={tab}
        setTab={setTab}
        onClose={() => setMenuOpen(false)}
        onLogout={onLogout}
        me={me}
        openIncidents={openIncidents}
      />

      {/* Page content */}
      <main className="rb-main">
        {error && <div className="billing-alert billing-alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

        {tab === 'avisos' && (
          <>
            {loadingAnn && <p className="muted" style={{ padding: '2rem', textAlign: 'center' }}>Cargando avisos...</p>}
            {!loadingAnn && announcements.length === 0 && (
              <div className="ann-empty">
                <svg viewBox="0 0 24 24" fill="none" stroke="#405675" strokeWidth="1.5" width="48" height="48">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <p>No hay avisos publicados por el momento.</p>
              </div>
            )}
            <div className="ann-grid">
              {announcements.map((a) => <AnnouncementCard key={a.id} a={a} onClick={setSelected} />)}
            </div>
          </>
        )}

        {tab === 'incidencias' && (
          <IncidenciasTab
            incidents={incidents}
            loadingInc={loadingInc}
            token={token}
            onReport={() => setShowIncidentForm(true)}
          />
        )}
      </main>

      {/* Bottom navigation */}
      <nav className="rb-bottom-nav" aria-label="Navegación principal">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`rb-bnav-item${tab === item.key ? ' rb-bnav-active' : ''}`}
            onClick={() => setTab(item.key)}
          >
            <span className="rb-bnav-icon">
              {item.icon}
              {item.key === 'incidencias' && openIncidents > 0 && (
                <span className="rb-bnav-badge">{openIncidents}</span>
              )}
            </span>
            <span className="rb-bnav-label">{item.label}</span>
          </button>
        ))}
      </nav>

      {selected && <AnnouncementDetailModal a={selected} onClose={() => setSelected(null)} />}
      {showIncidentForm && (
        <IncidentReportModal
          token={token}
          me={me}
          onClose={() => setShowIncidentForm(false)}
          onCreated={(inc) => { setIncidents((prev) => [inc, ...prev]); setShowIncidentForm(false) }}
        />
      )}
    </div>
  )
}