import { useMemo, useRef, useState } from 'react'
import { bulkCreateUsers, createUser, updateUser } from '../services/residentApi'
import UsersTable from '../components/users/UsersTable'

function generatePassword(length = 10) {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

// ── Parseo de CSV ─────────────────────────────────────────────────────────────

function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) return { rows: [], headers: [] }
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
  const rows = lines.slice(1).map((line, idx) => {
    const vals = []
    let cur = ''
    let inQuote = false
    for (const ch of line) {
      if (ch === '"') { inQuote = !inQuote; continue }
      if (ch === ',' && !inQuote) { vals.push(cur.trim()); cur = ''; continue }
      cur += ch
    }
    vals.push(cur.trim())
    const obj = { _row: idx + 2 }
    headers.forEach((h, i) => { obj[h] = vals[i] ?? '' })
    return obj
  })
  return { rows, headers }
}

function csvRowToUserCreate(row) {
  return {
    name: row.name || '',
    email: row.email || '',
    password: row.password || '',
    quota: 0,
    is_super_admin: false,
    building: row.building || row.edificio || null,
    apartment: row.apartment || row.departamento || null,
  }
}

function validateCsvRow(row, idx) {
  const errors = []
  if (!row.name) errors.push('Nombre requerido')
  if (!row.email || !/\S+@\S+\.\S+/.test(row.email)) errors.push('Email inválido')
  if (!row.password || row.password.length < 6) errors.push('Contraseña mínimo 6 chars')
  return errors.length ? { row: idx + 2, email: row.email, errors } : null
}

function downloadTemplate() {
  const content = [
    'name,email,password,building,apartment',
    'Juan Pérez,juan@ejemplo.com,segura123,A,101',
    'María López,maria@ejemplo.com,clave456,B,202',
  ].join('\n')
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'plantilla_residentes.csv'
  a.click()
  URL.revokeObjectURL(url)
}

// ── Modal: crear/editar usuario individual ──────────────────────────────────────────

function UserFormModal({ token, editUser, onClose, onSaved, departamentos = [] }) {
  const isEdit = Boolean(editUser)
  const [form, setForm] = useState(() => {
    if (isEdit) {
      return {
        name: editUser.name || '',
        email: editUser.email || '',
        password: '',
        departamento_id: editUser.departamento_id || '',
        is_titular: editUser.is_titular || false
      }
    }
    return { name: '', email: '', password: '', departamento_id: '', is_titular: false }
  })
  
  const initialTorreId = isEdit && editUser.departamento_id
    ? departamentos.find(d => d.id === editUser.departamento_id)?.torre_id || ''
    : ''
  const [selectedTorreId, setSelectedTorreId] = useState(initialTorreId)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Extraer torres únicas de los deptos disponibles
  const torresUnicas = Array.from(
    new Map(departamentos.map((d) => [d.torre_id, d.torre])).entries()
  ).map(([, t]) => t).sort((a, b) => a.nombre.localeCompare(b.nombre))

  const deptosFiltrados = selectedTorreId
    ? departamentos.filter((d) => d.torre_id === Number(selectedTorreId))
    : departamentos

  function change(e) {
    const { name, value, type, checked } = e.target
    if (name === 'torre_selector') {
      setSelectedTorreId(value)
      setForm((p) => ({ ...p, departamento_id: '' }))
      return
    }
    setForm((p) => ({ ...p, [name]: type === 'checkbox' ? checked : value }))
  }

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        quota: 0,
        departamento_id: form.departamento_id ? parseInt(form.departamento_id, 10) : null,
        is_titular: form.departamento_id ? form.is_titular : false,
      }
      
      if (!isEdit) {
        payload.password = form.password
        payload.is_super_admin = false
      } else {
        if (form.password) {
          payload.password = form.password
        }
      }

      if (isEdit) {
        const user = await updateUser(token, editUser.id, payload)
        onSaved(user)
      } else {
        const user = await createUser(token, payload)
        onSaved(user)
      }
    } catch (e) { setError(e.message) }
    finally { setSaving(false) }
  }

  return (
    <div className="billing-modal-overlay" onClick={onClose}>
      <div className="billing-modal" onClick={(e) => e.stopPropagation()}>
        <div className="billing-modal-header">
          <h2>{isEdit ? 'Editar residente' : 'Nuevo residente'}</h2>
          <button className="billing-modal-close" onClick={onClose} type="button">✕</button>
        </div>
        <form onSubmit={submit} className="billing-modal-body">
          {error && <div className="billing-alert billing-alert-error">{error}</div>}
          <label className="billing-field">
            <span>Nombre completo</span>
            <input name="name" value={form.name} onChange={change} required maxLength={150} />
          </label>
          <label className="billing-field">
            <span>Email</span>
            <input name="email" type="email" value={form.email} onChange={change} required />
          </label>
          <label className="billing-field">
            <span>{isEdit ? 'Contraseña (dejar en blanco para no cambiar)' : 'Contraseña (mínimo 6 caracteres)'}</span>
            <input name="password" type="password" value={form.password} onChange={change} required={!isEdit} minLength={6} />
          </label>

          {/* Departamento (condominio estructurado) */}
          {departamentos.length > 0 ? (
            <>
              <div className="users-form-row">
                <label className="billing-field">
                  <span>Torre</span>
                  <select name="torre_selector" value={selectedTorreId} onChange={change}>
                    <option value="">Todas las torres</option>
                    {torresUnicas.map((t) => (
                      <option key={t.id} value={t.id}>Torre {t.nombre}</option>
                    ))}
                  </select>
                </label>
                <label className="billing-field">
                  <span>Departamento</span>
                  <select name="departamento_id" value={form.departamento_id} onChange={change}>
                    <option value="">Sin asignar</option>
                    {deptosFiltrados
                      .sort((a, b) => a.numero.localeCompare(b.numero, undefined, { numeric: true }))
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.torre?.nombre} — {d.numero}
                          {d.residentes?.length > 0 ? ` (${d.residentes.length} residente${d.residentes.length > 1 ? 's' : ''})` : ' (vacío)'}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
              {form.departamento_id && (
                <label className="billing-field billing-field-row">
                  <input name="is_titular" type="checkbox" checked={form.is_titular} onChange={change} />
                  <span>Marcar como titular del departamento</span>
                </label>
              )}
            </>
          ) : (
            <p className="billing-field" style={{ fontSize: '0.82rem', color: 'var(--color-text-muted,#6b7280)' }}>
              No hay departamentos configurados. Ve a <strong>Condominio</strong> para crearlos.
            </p>
          )}
          <div className="billing-modal-footer">
            <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear residente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Modal: importación CSV ────────────────────────────────────────────────────

function CsvImportModal({ token, onClose, onImported, departamentos = [] }) {
  const fileRef = useRef(null)
  const [parsed, setParsed] = useState(null)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState(null)
  const [parseError, setParseError] = useState('')

  function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setParseError('')
    setParsed(null)
    setResult(null)
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const { rows } = parseCSV(ev.target.result)
        if (!rows.length) { setParseError('El archivo no contiene filas de datos.'); return }
        const first = rows[0]
        if (!('name' in first) || !('email' in first) || !('password' in first)) {
          setParseError('Columnas requeridas: name, email, password')
          return
        }
        const validationErrors = rows.map(validateCsvRow).filter(Boolean)
        setParsed({ rows, validationErrors })
      } catch { setParseError('No se pudo leer el archivo CSV.') }
    }
    reader.readAsText(file, 'UTF-8')
  }

  async function handleImport() {
    if (!parsed) return
    setImporting(true)
    try {
      // Map rows to include departamento_id (if matches) and is_titular when depto has no titular
      const deptoMap = new Map()
      departamentos.forEach((d) => {
        const torreNombre = (d.torre?.nombre || d.torre_nombre || '').toString().toLowerCase()
        const numero = (d.numero || '').toString().toLowerCase()
        deptoMap.set(`${torreNombre}||${numero}`, d)
      })

      const assignedTitular = new Set()

      const payload = parsed.rows.map((r) => {
        const base = csvRowToUserCreate(r)
        const key = `${(r.building || r.edificio || '').toString().toLowerCase()}||${(r.apartment || r.departamento || '').toString().toLowerCase()}`
        const depto = deptoMap.get(key)
        if (depto) {
          base.departamento_id = depto.id
          // If depto already has titular (from server data), don't mark. Otherwise, mark first imported as titular.
          const hasTitular = (depto.residentes || []).some((x) => x.is_titular)
          if (!hasTitular && !assignedTitular.has(depto.id)) {
            base.is_titular = true
            assignedTitular.add(depto.id)
          }
        }
        return base
      })

      const res = await bulkCreateUsers(token, payload)
      setResult(res)
      if (res.created?.length > 0) onImported()
    } catch (e) { setParseError(e.message) }
    finally { setImporting(false) }
  }

  const validCount = parsed ? parsed.rows.length - parsed.validationErrors.length : 0

  return (
    <div className="billing-modal-overlay" onClick={!importing ? onClose : undefined}>
      <div className="billing-modal users-csv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="billing-modal-header">
          <h2>Importar residentes desde CSV</h2>
          <button className="billing-modal-close" onClick={onClose} type="button" disabled={importing}>✕</button>
        </div>
        <div className="billing-modal-body">

          {!result && (
            <div className="users-csv-instructions">
              <p>
                Tener en cuenta: Primera fila del CSV se toma como encabezados.<br />
                Requerido: <code>name</code>, <code>email</code>, <code>password</code><br />
                Opcional: <code>building</code>, <code>apartment</code>
              </p>
              <button type="button" className="btn-sm btn-outline" onClick={downloadTemplate}>
                ↓ Descargar plantilla CSV
              </button>
            </div>
          )}

          {!result && (
            <label className="billing-field">
              <span>Seleccionar archivo CSV</span>
              <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={handleFile} className="billing-file-input" />
            </label>
          )}

          {parseError && <div className="billing-alert billing-alert-error">{parseError}</div>}

          {parsed && !result && (
            <>
              <div className="users-csv-summary">
                <span className="billing-badge badge-partial">{parsed.rows.length} filas</span>
                <span className="billing-badge badge-paid">{validCount} válidas</span>
                {parsed.validationErrors.length > 0 && (
                  <span className="billing-badge badge-pending">{parsed.validationErrors.length} con errores</span>
                )}
              </div>

              {parsed.validationErrors.length > 0 && (
                <div className="billing-alert billing-alert-warning">
                  Las filas con errores serán reportadas sin detener la importación.
                  <ul className="users-csv-error-list">
                    {parsed.validationErrors.slice(0, 6).map((e) => (
                      <li key={e.row}>Fila {e.row} ({e.email || '—'}): {e.errors.join(', ')}</li>
                    ))}
                    {parsed.validationErrors.length > 6 && <li>...y {parsed.validationErrors.length - 6} más</li>}
                  </ul>
                </div>
              )}

              <div className="billing-table-wrap users-csv-preview">
                <table className="billing-table billing-table-sm">
                  <thead>
                    <tr><th>#</th><th>Nombre</th><th>Email</th><th>Edificio</th><th>Depto</th><th>Cuota</th><th>Estado</th></tr>
                  </thead>
                  <tbody>
                    {parsed.rows.slice(0, 50).map((row, i) => {
                      const err = parsed.validationErrors.find((e) => e.row === i + 2)
                      return (
                        <tr key={i} className={err ? 'users-csv-row-error' : ''}>
                          <td>{i + 2}</td>
                          <td>{row.name || '—'}</td>
                          <td>{row.email || '—'}</td>
                          <td>{row.building || row.edificio || '—'}</td>
                          <td>{row.apartment || row.departamento || '—'}</td>
                          <td>${parseFloat(row.quota || row.cuota || '0').toFixed(2)}</td>
                          <td>{err
                            ? <span className="billing-badge badge-pending">Error</span>
                            : <span className="billing-badge badge-paid">OK</span>
                          }</td>
                        </tr>
                      )
                    })}
                    {parsed.rows.length > 50 && (
                      <tr><td colSpan="7" className="billing-empty">...y {parsed.rows.length - 50} filas más</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {result && (
            <div className="users-import-result">
              <div className="billing-alert billing-alert-success">
                ✓ <strong>{result.created?.length || 0}</strong> residente(s) importado(s) exitosamente.
              </div>
              {result.errors?.length > 0 && (
                <div className="billing-alert billing-alert-warning">
                  {result.errors.length} fila(s) fallidas:
                  <ul className="users-csv-error-list">
                    {result.errors.map((e) => (
                      <li key={e.row}>Fila {e.row} — {e.email}: {e.reason}</li>
                    ))}
                  </ul>
                </div>
              )}
              <button type="button" className="btn-outline" onClick={onClose}>Cerrar</button>
            </div>
          )}

          {!result && (
            <div className="billing-modal-footer">
              <button type="button" className="btn-outline" onClick={onClose} disabled={importing}>Cancelar</button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleImport}
                disabled={!parsed || validCount === 0 || importing}
              >
                {importing ? 'Importando...' : `Importar ${validCount} residente(s)`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Página principal ──────────────────────────────────────────────────────────

export default function UsersPage({ users, token, onRefresh, departamentos = [] }) {
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState(null)
  const [editingUser, setEditingUser] = useState(null)
  const [successMsg, setSuccessMsg] = useState('')
  const [resettingId, setResettingId] = useState(null)

  async function handleResetPassword(user) {
    const newPassword = generatePassword(10)
    setResettingId(user.id)
    try {
      await updateUser(token, user.id, { password: newPassword })
      const text = `Correo: ${user.email}\nNombre: ${user.name}\nNueva contraseña: ${newPassword}`
      await navigator.clipboard.writeText(text)
      flash(`Contraseña cambiada para ${user.name}. Datos copiados al portapapeles.`)
    } catch (e) {
      flash(`Error al cambiar contraseña: ${e.message}`)
    } finally {
      setResettingId(null)
    }
  }

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim()
    if (!q) return users
    return users.filter((u) =>
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.apartment && u.apartment.toLowerCase().includes(q)),
    )
  }, [query, users])

  function flash(msg) { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(''), 4500) }

  function handleCreated() { setModal(null); flash('Residente creado correctamente.'); onRefresh?.() }
  function handleImported() { setModal(null); flash('Importación completada.'); onRefresh?.() }

  return (
    <section className="page-padding">
      <div className="card users-toolbar">
        <div className="users-toolbar-search">
          {/* <label className="label" htmlFor="users-search">Buscar residente</label> */}
          <input
            id="users-search"
            className="input"
            style={{maxWidth: '800px'}}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar residente"
          />
        </div>
        <div className="users-toolbar-actions">
          <span className="users-count">{filtered.length} residente{filtered.length !== 1 ? 's' : ''}</span>
          <button className="btn-success" type="button" onClick={() => setModal('csv')}>
            ↑  Importar CSV
          </button>
          <button className="btn-success" type="button" onClick={() => { setEditingUser(null); setModal('form') }}>
            +  Nuevo residente
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="billing-alert billing-alert-success" style={{ marginBottom: '0.75rem' }}>
          {successMsg}
        </div>
      )}

      <UsersTable 
        users={filtered} 
        onResetPassword={handleResetPassword} 
        resettingId={resettingId} 
        onEdit={(user) => { setEditingUser(user); setModal('form') }}
      />

      {modal === 'form' && (
        <UserFormModal 
          token={token} 
          editUser={editingUser}
          departamentos={departamentos} 
          onClose={() => setModal(null)} 
          onSaved={(u) => { 
            setModal(null)
            flash(editingUser ? 'Residente actualizado.' : 'Residente creado correctamente.')
            onRefresh?.()
          }} 
        />
      )}
      {modal === 'csv' && (
            <CsvImportModal token={token} onClose={() => setModal(null)} onImported={handleImported} departamentos={departamentos} />
          )}
    </section>
  )
}
