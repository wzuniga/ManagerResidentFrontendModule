import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createDepartamento,
  createTorre,
  deleteDepartamento,
  deleteTorre,
  getDepartamentos,
  getTorres,
  setTitular,
  updateDepartamento,
  updateTorre,
} from '../services/residentApi'

// ── CSV parser (Torre, Numero) ────────────────────────────────────────────────

function parseCsvCondominio(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) return { rows: [], error: 'El archivo no tiene filas de datos.' }
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
  const torreIdx = headers.findIndex((h) => h === 'torre')
  const numIdx   = headers.findIndex((h) => ['numero', 'número', 'num', 'depto', 'departamento'].includes(h))
  const debtIdx  = headers.findIndex((h) => ['previous_debt', 'deuda', 'deuda_previa'].includes(h))
  if (torreIdx === -1 || numIdx === -1)
    return { rows: [], error: 'Columnas requeridas: torre, numero' }
  const rows = []
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim())
    const torre = cols[torreIdx]
    const numero = cols[numIdx]
    const previous_debt = debtIdx !== -1 ? parseFloat(cols[debtIdx]) || 0 : 0
    if (!torre || !numero) continue
    rows.push({ torre, numero, previous_debt })
  }
  if (!rows.length) return { rows: [], error: 'No se encontraron filas válidas.' }
  return { rows, error: null }
}

function downloadCsvTemplate() {
  const content = ['torre,numero,previous_debt', 'A,101,0', 'A,102,500', 'B,201,0'].join('\n')
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'plantilla_condominio.csv'
  a.click()
  URL.revokeObjectURL(url)
}

// ── CSV Import Modal ──────────────────────────────────────────────────────────

function CsvCondominioModal({ token, onClose, onImported }) {
  const fileRef = useRef(null)
  const [parsed, setParsed]     = useState(null)   // { rows, error }
  const [parseError, setParseError] = useState('')
  const [importing, setImporting] = useState(false)
  const [result, setResult]     = useState(null)   // { torres_created, deptos_created, skipped }

  function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setParseError('')
    setParsed(null)
    setResult(null)
    const reader = new FileReader()
    reader.onload = (ev) => {
      const { rows, error } = parseCsvCondominio(ev.target.result)
      if (error) { setParseError(error); return }
      setParsed(rows)
    }
    reader.readAsText(file, 'UTF-8')
  }

  async function handleImport() {
    if (!parsed) return
    setImporting(true)
    setParseError('')
    try {
      // 1. Obtener estado actual
      const [torresActuales, deptosActuales] = await Promise.all([
        getTorres(token),
        getDepartamentos(token),
      ])

      // Mapa de torres por nombre (case-insensitive) → objeto torre
      const torreMap = new Map(torresActuales.map((t) => [t.nombre.toLowerCase(), t]))

      // 2. Crear torres faltantes (únicas en el CSV)
      const torresEnCsv = [...new Set(parsed.map((r) => r.torre))]
      let torres_created = 0
      for (const nombreCsv of torresEnCsv) {
        if (!torreMap.has(nombreCsv.toLowerCase())) {
          const nueva = await createTorre(token, { nombre: nombreCsv })
          torreMap.set(nueva.nombre.toLowerCase(), nueva)
          torres_created++
        }
      }

      // 3. Crear departamentos faltantes
      const deptosActualizados = await getDepartamentos(token)
      const deptoKeys = new Set(deptosActualizados.map((d) => `${d.torre_id}-${d.numero.toLowerCase()}`))

      let deptos_created = 0
      let skipped = 0
      for (const row of parsed) {
        const torre = torreMap.get(row.torre.toLowerCase())
        if (!torre) { skipped++; continue }
        const key = `${torre.id}-${row.numero.toLowerCase()}`
        if (deptoKeys.has(key)) { skipped++; continue }
        await createDepartamento(token, {
          torre_id: torre.id,
          numero: row.numero,
          previous_debt: row.previous_debt,
        })
        deptoKeys.add(key)
        deptos_created++
      }

      setResult({ torres_created, deptos_created, skipped })
      onImported()
    } catch (e) {
      setParseError(e.message)
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="billing-modal-overlay" onClick={!importing ? onClose : undefined}>
      <div className="billing-modal users-csv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="billing-modal-header">
          <h2>Importar condominio desde CSV</h2>
          <button className="billing-modal-close" onClick={onClose} type="button" disabled={importing}>✕</button>
        </div>
        <div className="billing-modal-body">
          {!result ? (
            <>
              <div className="users-csv-instructions">
                <p>
                  Primera fila: encabezados.<br />
                  Requerido: <code>torre</code>, <code>numero</code><br />
                  Opcional: <code>previous_debt</code> (deuda inicial)
                </p>
                <button type="button" className="btn-outline btn-sm" onClick={downloadCsvTemplate}>
                  Descargar plantilla
                </button>
              </div>

              <label className="billing-field" style={{ marginTop: '1rem' }}>
                <span>Archivo CSV</span>
                <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={handleFile} />
              </label>

              {parseError && <div className="billing-alert billing-alert-error">{parseError}</div>}

              {parsed && (
                <div className="billing-alert" style={{ background: '#f0fdf4', border: '1px solid #86efac', color: '#166534', borderRadius: 8, padding: '0.6rem 0.9rem', marginTop: '0.5rem' }}>
                  <strong>{parsed.length} fila(s)</strong> listas para importar.
                  <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.2rem', fontSize: '0.82rem' }}>
                    {[...new Set(parsed.map(r => r.torre))].map(t => (
                      <li key={t}>Torre <strong>{t}</strong>: {parsed.filter(r => r.torre === t).length} depto(s)</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="billing-modal-footer">
                <button type="button" className="btn-outline" onClick={onClose} disabled={importing}>Cancelar</button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleImport}
                  disabled={!parsed || importing}
                >
                  {importing ? 'Importando...' : 'Importar'}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="billing-alert billing-alert-success">
                <strong>Importación completada</strong><br />
                Torres creadas: <strong>{result.torres_created}</strong><br />
                Departamentos creados: <strong>{result.deptos_created}</strong><br />
                Omitidos (ya existían): <strong>{result.skipped}</strong>
              </div>
              <div className="billing-modal-footer">
                <button type="button" className="btn-primary" onClick={onClose}>Cerrar</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function Modal({ title, onClose, children }) {
  return (
    <div className="billing-modal-overlay" onClick={onClose}>
      <div className="billing-modal" onClick={(e) => e.stopPropagation()}>
        <div className="billing-modal-header">
          <h2>{title}</h2>
          <button className="billing-modal-close" onClick={onClose} type="button">✕</button>
        </div>
        <div className="billing-modal-body">{children}</div>
      </div>
    </div>
  )
}

// ── Condominio Page ───────────────────────────────────────────────────────────

export default function CondominioPage({ token }) {
  const [torres, setTorres] = useState([])
  const [deptos, setDeptos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Modals
  const [torreModal, setTorreModal] = useState(null) // null | { mode:'create'|'edit', torre? }
  const [deptoModal, setDeptoModal] = useState(null) // null | { mode:'create'|'edit', depto?, torre_id? }
  const [csvModal, setCsvModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [modalError, setModalError] = useState('')

  // Forms
  const [torreForm, setTorreForm] = useState({ nombre: '' })
  const [deptoForm, setDeptoForm] = useState({ numero: '', torre_id: '', previous_debt: '0' })

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [t, d] = await Promise.all([getTorres(token), getDepartamentos(token)])
      setTorres(t)
      setDeptos(d)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { load() }, [load])

  function flash(msg) {
    setSuccess(msg)
    setTimeout(() => setSuccess(''), 3500)
  }

  // ── Torres ──────────────────────────────────────────────────────────────────

  function openCreateTorre() {
    setTorreForm({ nombre: '' })
    setModalError('')
    setTorreModal({ mode: 'create' })
  }

  function openEditTorre(torre) {
    setTorreForm({ nombre: torre.nombre })
    setModalError('')
    setTorreModal({ mode: 'edit', torre })
  }

  async function saveTorre(e) {
    e.preventDefault()
    setSaving(true)
    setModalError('')
    try {
      if (torreModal.mode === 'create') {
        await createTorre(token, { nombre: torreForm.nombre.trim() })
        flash('Torre creada.')
      } else {
        await updateTorre(token, torreModal.torre.id, { nombre: torreForm.nombre.trim() })
        flash('Torre actualizada.')
      }
      setTorreModal(null)
      load()
    } catch (e) {
      setModalError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteTorre(torre) {
    const deptosEnTorre = deptos.filter((d) => d.torre_id === torre.id)
    const msg = deptosEnTorre.length > 0
      ? `¿Eliminar la torre "${torre.nombre}" y sus ${deptosEnTorre.length} departamento(s)? Esta acción no se puede deshacer.`
      : `¿Eliminar la torre "${torre.nombre}"?`
    if (!window.confirm(msg)) return
    try {
      await deleteTorre(token, torre.id)
      flash('Torre eliminada.')
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  // ── Departamentos ────────────────────────────────────────────────────────────

  function openCreateDepto(torre_id) {
    setDeptoForm({ numero: '', torre_id: String(torre_id), previous_debt: '0' })
    setModalError('')
    setDeptoModal({ mode: 'create', torre_id })
  }

  function openEditDepto(depto) {
    setDeptoForm({ numero: depto.numero, torre_id: String(depto.torre_id), previous_debt: String(depto.previous_debt ?? 0) })
    setModalError('')
    setDeptoModal({ mode: 'edit', depto })
  }

  async function saveDepto(e) {
    e.preventDefault()
    setSaving(true)
    setModalError('')
    try {
      const payload = {
        numero: deptoForm.numero.trim(),
        torre_id: parseInt(deptoForm.torre_id, 10),
      }
      if (deptoModal.mode === 'create') {
        payload.previous_debt = parseFloat(deptoForm.previous_debt) || 0
        await createDepartamento(token, payload)
        flash('Departamento creado.')
      } else {
        await updateDepartamento(token, deptoModal.depto.id, payload)
        flash('Departamento actualizado.')
      }
      setDeptoModal(null)
      load()
    } catch (e) {
      setModalError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteDepto(depto) {
    const n = depto.residentes?.length || 0
    const msg = n > 0
      ? `¿Eliminar el departamento ${depto.numero} (Torre ${depto.torre?.nombre})? ${n} residente(s) perderán su asignación.`
      : `¿Eliminar el departamento ${depto.numero}?`
    if (!window.confirm(msg)) return
    try {
      await deleteDepartamento(token, depto.id)
      flash('Departamento eliminado.')
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  async function handleSetTitular(deptoId, userId, userName) {
    if (!window.confirm(`¿Marcar a ${userName} como titular del departamento?`)) return
    try {
      await setTitular(token, deptoId, userId)
      flash(`${userName} marcado como titular.`)
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  // ── Stats ──────────────────────────────────────────────────────────────────

  const totalResidentes = deptos.reduce((s, d) => s + (d.residentes?.length || 0), 0)
  const deptosConTitular = deptos.filter((d) => d.residentes?.some((r) => r.is_titular)).length
  const deptosVacios = deptos.filter((d) => !d.residentes?.length).length

  // ── Render ─────────────────────────────────────────────────────────────────

  if (loading) return <div className="billing-loading">Cargando condominio...</div>

  return (
    <div className="condo-page card page-padding">

      {/* Header */}
      <div className="condo-header">
        <div>
          <h1 className="condo-title">Condominio</h1>
          <p className="condo-subtitle">Gestiona torres, departamentos y titulares</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn-outline btn-sm" onClick={() => setCsvModal(true)} type="button">
            ⬆ Importar CSV
          </button>
          <button className="btn-success" onClick={openCreateTorre} type="button">
            + Nueva torre
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error   && <div className="billing-alert billing-alert-error">{error}</div>}
      {success && <div className="billing-alert billing-alert-success">{success}</div>}

      {/* Stats bar */}
      <div className="condo-stats">
        <div className="condo-stat">
          <span className="condo-stat-num">{torres.length}</span>
          <span className="condo-stat-label">Torres</span>
        </div>
        <div className="condo-stat">
          <span className="condo-stat-num">{deptos.length}</span>
          <span className="condo-stat-label">Deptos</span>
        </div>
        <div className="condo-stat">
          <span className="condo-stat-num">{totalResidentes}</span>
          <span className="condo-stat-label">Residentes</span>
        </div>
        <div className="condo-stat">
          <span className="condo-stat-num">{deptosConTitular}</span>
          <span className="condo-stat-label">Con titular</span>
        </div>
        {deptosVacios > 0 && (
          <div className="condo-stat condo-stat-warn">
            <span className="condo-stat-num">{deptosVacios}</span>
            <span className="condo-stat-label">Sin residente</span>
          </div>
        )}
      </div>

      {/* Empty state */}
      {torres.length === 0 && (
        <div className="billing-empty">
          No hay torres configuradas. Crea la primera para empezar.
        </div>
      )}

      {/* Torres board */}
      <div className="condo-board">
        {torres.map((torre) => {
          const torreFDeptos = deptos
            .filter((d) => d.torre_id === torre.id)
            .sort((a, b) => a.numero.localeCompare(b.numero, undefined, { numeric: true }))

          return (
            <div key={torre.id} className="condo-torre">
              {/* Torre header */}
              <div className="condo-torre-header">
                <span className="condo-torre-name">Torre {torre.nombre}</span>
                <div className="condo-torre-actions">
                  <button
                    className="btn-sm btn-outline"
                    onClick={() => openEditTorre(torre)}
                    type="button"
                    title="Editar torre"
                  >✏</button>
                  <button
                    className="btn-sm btn-danger"
                    onClick={() => handleDeleteTorre(torre)}
                    type="button"
                    title="Eliminar torre"
                  >✕</button>
                </div>
              </div>

              {/* Badge */}
              <div className="condo-torre-meta">
                {torreFDeptos.length} depto{torreFDeptos.length !== 1 ? 's' : ''}
              </div>

              {/* Departamentos */}
              <div className="condo-deptos">
                {torreFDeptos.length === 0 && (
                  <p className="condo-empty-torre">Sin departamentos</p>
                )}

                {torreFDeptos.map((depto) => {
                  const titular = depto.residentes?.find((r) => r.is_titular)
                  const otros = depto.residentes?.filter((r) => !r.is_titular) || []

                  return (
                    <div
                      key={depto.id}
                      className={`condo-depto ${depto.residentes?.length === 0 ? 'condo-depto-empty' : ''}`}
                    >
                      <div className="condo-depto-header">
                      <span className="condo-depto-num">Depto {depto.numero}</span>
                        <div className="condo-depto-actions">
                          <button
                            className="btn-sm btn-outline"
                            onClick={() => openEditDepto(depto)}
                            type="button"
                            title="Editar departamento"
                          >✏</button>
                          <button
                            className="btn-sm btn-danger"
                            onClick={() => handleDeleteDepto(depto)}
                            type="button"
                            title="Eliminar"
                          >✕</button>
                        </div>
                      </div>

                      {/* Titular */}
                      {titular ? (
                        <div className="condo-resident condo-resident-titular">
                          <span className="condo-titular-star">★</span>
                          <span className="condo-resident-name">{titular.name}</span>
                          <span className="condo-badge-titular">Titular</span>
                        </div>
                      ) : (
                        <p className="condo-no-titular">Sin titular</p>
                      )}

                      {/* Otros residentes */}
                      {otros.map((r) => (
                        <div key={r.id} className="condo-resident">
                          <span className="condo-resident-name">{r.name}</span>
                          <button
                            className="btn-sm condo-btn-titular"
                            onClick={() => handleSetTitular(depto.id, r.id, r.name)}
                            type="button"
                            title="Marcar como titular"
                          >☆ Titular</button>
                        </div>
                      ))}

                      {depto.residentes?.length === 0 && (
                        <p className="condo-no-residents">Sin residentes</p>
                      )}
                      {depto.previous_debt > 0 && (
                        <p className="condo-no-titular" style={{ color: '#b45309' }}>
                          Deuda inicial: ${depto.previous_debt.toFixed(2)}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Add depto button */}
              <button
                className="condo-add-depto"
                onClick={() => openCreateDepto(torre.id)}
                type="button"
              >
                + Agregar departamento
              </button>
            </div>
          )
        })}
      </div>

      {/* ── CSV Import Modal ──────────────────────────────────────────────── */}
      {csvModal && (
        <CsvCondominioModal
          token={token}
          onClose={() => setCsvModal(false)}
          onImported={() => { setCsvModal(false); load() }}
        />
      )}

      {/* ── Torre Modal ────────────────────────────────────────────────────── */}
      {torreModal && (
        <Modal
          title={torreModal.mode === 'create' ? 'Nueva torre' : `Editar torre "${torreModal.torre.nombre}"`}
          onClose={() => setTorreModal(null)}
        >
          {modalError && <div className="billing-alert billing-alert-error">{modalError}</div>}
          <form onSubmit={saveTorre}>
            <label className="billing-field">
              <span>Nombre de la torre (ej: A, B, Norte, 1…)</span>
              <input
                value={torreForm.nombre}
                onChange={(e) => setTorreForm({ nombre: e.target.value })}
                required
                maxLength={50}
                autoFocus
              />
            </label>
            <div className="billing-modal-footer">
              <button type="button" className="btn-outline" onClick={() => setTorreModal(null)}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Departamento Modal ──────────────────────────────────────────────── */}
      {deptoModal && (
        <Modal
          title={deptoModal.mode === 'create' ? 'Nuevo departamento' : `Editar departamento ${deptoModal.depto.numero}`}
          onClose={() => setDeptoModal(null)}
        >
          {modalError && <div className="billing-alert billing-alert-error">{modalError}</div>}
          <form onSubmit={saveDepto}>
            <label className="billing-field">
              <span>Número / identificador del departamento (ej: 101, 202, PH…)</span>
              <input
                value={deptoForm.numero}
                onChange={(e) => setDeptoForm((p) => ({ ...p, numero: e.target.value }))}
                required
                maxLength={20}
                autoFocus
              />
            </label>
            <label className="billing-field">
              <span>Torre</span>
              <select
                value={deptoForm.torre_id}
                onChange={(e) => setDeptoForm((p) => ({ ...p, torre_id: e.target.value }))}
                required
              >
                <option value="">Seleccionar torre...</option>
                {torres.map((t) => (
                  <option key={t.id} value={t.id}>Torre {t.nombre}</option>
                ))}
              </select>
            </label>
            <label className="billing-field">
              <span>Deuda previa al registro ($){deptoModal.mode === 'edit' ? ' — solo lectura' : ''}</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={deptoForm.previous_debt}
                onChange={(e) => setDeptoForm((p) => ({ ...p, previous_debt: e.target.value }))}
                readOnly={deptoModal.mode === 'edit'}
                placeholder="0.00"
              />
            </label>
            <div className="billing-modal-footer">
              <button type="button" className="btn-outline" onClick={() => setDeptoModal(null)}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
