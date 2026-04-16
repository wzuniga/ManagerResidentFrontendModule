import { useEffect, useRef, useState } from 'react'

const LS_KEY = 'reglamento_pdf_url'

function detectMobile() {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
}

function toAbsoluteUrl(url) {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return window.location.origin + (url.startsWith('/') ? url : '/' + url)
}

export default function ReglamentoPage() {
  const [pdfUrl, setPdfUrl] = useState(() => localStorage.getItem(LS_KEY) || '')
  const [viewer, setViewer] = useState(() => detectMobile() ? 'gdocs' : 'native')
  const [editModal, setEditModal] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const [iframeLoading, setIframeLoading] = useState(true)
  const iframeRef = useRef(null)

  // Reset loading indicator whenever URL or viewer changes
  useEffect(() => {
    setIframeLoading(true)
  }, [pdfUrl, viewer])

  function openEdit() {
    setUrlInput(pdfUrl)
    setEditModal(true)
  }

  function saveUrl() {
    const trimmed = urlInput.trim()
    setPdfUrl(trimmed)
    if (trimmed) {
      localStorage.setItem(LS_KEY, trimmed)
    } else {
      localStorage.removeItem(LS_KEY)
    }
    setEditModal(false)
  }

  const gdocsUrl = pdfUrl
    ? `https://docs.google.com/viewer?url=${encodeURIComponent(toAbsoluteUrl(pdfUrl))}&embedded=true`
    : ''

  const activeUrl = viewer === 'gdocs' ? gdocsUrl : pdfUrl

  return (
    <div className="regl-page page-padding">
      {/* Header */}
      <div className="billing-page-header">
        <div>
          <h1 className="billing-page-title">Reglamento</h1>
          <p className="billing-page-subtitle">
            Documento de normas y reglamento del condominio.
          </p>
        </div>
        <button className="btn-outline" type="button" onClick={openEdit}>
          ✎ Configurar PDF
        </button>
      </div>

      {!pdfUrl ? (
        /* ── Empty state ─────────────────────────────────── */
        <div className="regl-empty">
          <div className="regl-empty-icon">📄</div>
          <h2 className="regl-empty-title">Sin reglamento configurado</h2>
          <p className="regl-empty-sub">
            Agrega la URL del PDF del reglamento (puede ser una ruta relativa como{' '}
            <code>/reglamento.pdf</code> si el archivo está en la carpeta{' '}
            <code>public/</code>, o una URL pública).
          </p>
          <button className="btn-primary regl-empty-btn" type="button" onClick={openEdit}>
            + Agregar URL del PDF
          </button>
        </div>
      ) : (
        /* ── Viewer ──────────────────────────────────────── */
        <div className="regl-viewer-wrap">
          {/* Viewer toggle tabs */}
          <div className="regl-tabs">
            <button
              type="button"
              className={`regl-tab${viewer === 'native' ? ' regl-tab-active' : ''}`}
              onClick={() => setViewer('native')}
            >
              📎 Visor nativo
            </button>
            <button
              type="button"
              className={`regl-tab${viewer === 'gdocs' ? ' regl-tab-active' : ''}`}
              onClick={() => setViewer('gdocs')}
            >
              📱 Google Docs (recomendado para móvil)
            </button>
            <a
              className="regl-tab regl-tab-link"
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
            >
              ↗ Abrir en nueva pestaña
            </a>
          </div>

          {viewer === 'gdocs' && (
            <p className="regl-gdocs-note">
              El visor de Google Docs requiere que la URL sea pública y accesible desde internet.
              Si el archivo está en el servidor local, usa el <strong>Visor nativo</strong>.
            </p>
          )}

          {/* iframe */}
          <div className="regl-iframe-container">
            {iframeLoading && (
              <div className="regl-iframe-loading">
                <span className="regl-spinner" />
                <span>Cargando PDF…</span>
              </div>
            )}
            <iframe
              key={activeUrl}
              ref={iframeRef}
              src={activeUrl}
              className="regl-iframe"
              title="Reglamento del condominio"
              onLoad={() => setIframeLoading(false)}
              allowFullScreen
            />
          </div>
        </div>
      )}

      {/* ── Edit URL modal ────────────────────────────────── */}
      {editModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setEditModal(false)}>
          <div className="modal-content regl-modal">
            <div className="modal-header">
              <h2 className="modal-title">Configurar PDF del Reglamento</h2>
              <button className="modal-close" type="button" onClick={() => setEditModal(false)}>✕</button>
            </div>

            <div className="regl-modal-body">
              <p className="regl-modal-help">
                Ingresa la URL donde está alojado el PDF. Opciones:
              </p>
              <ul className="regl-modal-list">
                <li>
                  <strong>Archivo local:</strong> Coloca el PDF en la carpeta{' '}
                  <code>public/</code> del frontend y usa{' '}
                  <code>/reglamento.pdf</code>
                </li>
                <li>
                  <strong>URL externa:</strong> Cualquier URL pública que apunte directo al archivo PDF
                  (ej. Google Drive, Dropbox con link directo).
                </li>
              </ul>

              <label className="label" htmlFor="regl-url-input">URL del PDF</label>
              <input
                id="regl-url-input"
                className="input"
                type="url"
                placeholder="https://... o /reglamento.pdf"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') saveUrl() }}
                autoFocus
              />
            </div>

            <div className="modal-footer">
              {pdfUrl && (
                <button
                  className="btn-danger"
                  type="button"
                  onClick={() => { setUrlInput(''); saveUrl() }}
                >
                  Quitar PDF
                </button>
              )}
              <button className="btn-outline" type="button" onClick={() => setEditModal(false)}>
                Cancelar
              </button>
              <button className="btn-primary" type="button" onClick={saveUrl}>
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
