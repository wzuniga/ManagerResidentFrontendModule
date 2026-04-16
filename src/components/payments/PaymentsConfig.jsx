import { useEffect, useState } from 'react'
import {
  createFeeConfig,
  deleteFeeConfig,
  generateBills,
  getBills,
  getFeeConfigs,
} from '../../services/billingApi'

const CURRENT_MONTH = new Date().getMonth() + 1
const CURRENT_YEAR = new Date().getFullYear()

function emptyForm(departamentoId = '') {
  return {
    departamento_id: departamentoId,
    description: 'Cuota de mantenimiento',
    amount: '',
    billing_day: 1,
    is_active: true,
  }
}

export default function PaymentsConfig({ token, departamentos = [] }) {
  const [configs, setConfigs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [debtByDepto, setDebtByDepto] = useState({})

  // Modal de creación (solo crear, no editar)
  const [modal, setModal] = useState(null) // null | 'create'
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Generar cargos
  const [generating, setGenerating] = useState(false)
  const [genMonth, setGenMonth] = useState(CURRENT_MONTH)
  const [genYear, setGenYear] = useState(CURRENT_YEAR)

  async function loadDebt() {
    try {
      const [pendingBills, partialBills] = await Promise.all([
        getBills(token, { status: 'pending', limit: 1000 }),
        getBills(token, { status: 'partial', limit: 1000 }),
      ])
      const map = {}
      for (const b of [...pendingBills, ...partialBills]) {
        const remaining = b.amount - b.amount_paid
        if (remaining > 0) map[b.departamento_id] = (map[b.departamento_id] || 0) + remaining
      }
      setDebtByDepto(map)
    } catch { /* no bloquear si falla */ }
  }

  async function load() {
    setLoading(true)
    setError('')
    try {
      const data = await getFeeConfigs(token)
      setConfigs(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    loadDebt()
  }, []) // eslint-disable-line

  function openCreate() {
    setForm(emptyForm())
    setFormError('')
    setModal('create')
  }

  function closeModal() {
    setModal(null)
    setFormError('')
  }

  function handleFormChange(e) {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      const payload = {
        ...form,
        amount: parseFloat(form.amount),
        billing_day: parseInt(form.billing_day, 10),
        departamento_id: parseInt(form.departamento_id, 10),
      }
      await createFeeConfig(token, payload)
      flash('Configuración creada correctamente.')
      closeModal()
      load()
      loadDebt()
    } catch (e) {
      setFormError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(cfg) {
    if (!window.confirm(`¿Eliminar la configuración "${cfg.description}" del ${getDeptoName(cfg.departamento_id)}?`)) return
    try {
      await deleteFeeConfig(token, cfg.id)
      flash('Configuración eliminada.')
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  async function handleGenerate() {
    if (!window.confirm(`¿Generar cargos para ${genMonth}/${genYear}? Se omitirán los ya existentes.`)) return
    setGenerating(true)
    try {
      const result = await generateBills(token, { month: genMonth, year: genYear })
      flash(`Generados: ${result.created} cargo(s). Omitidos: ${result.skipped} (ya existían).`)
    } catch (e) {
      setError(e.message)
    } finally {
      setGenerating(false)
    }
  }

  function flash(msg) {
    setSuccess(msg)
    setTimeout(() => setSuccess(''), 4000)
  }

  function getDeptoName(deptoId) {
    const d = departamentos.find((d) => d.id === Number(deptoId))
    return d ? `Depto ${d.numero} — Torre ${d.torre?.nombre || '?'}` : `#${deptoId}`
  }

  function getDeptoDebt(deptoId) {
    return debtByDepto[deptoId] || 0
  }

  const MONTHS = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ]

  return (
    <div className="billing-page page-padding">
      <div className="billing-page-header">
        <div>
          <h1 className="billing-page-title">Configuración de cuotas</h1>
          <p className="billing-page-subtitle">
            Define qué monto y qué día del mes se genera el cargo para cada departamento.
          </p>
        </div>
        <button className="btn-primary" onClick={openCreate} type="button">
          + Nueva configuración
        </button>
      </div>

      {error && <div className="billing-alert billing-alert-error">{error}</div>}
      {success && <div className="billing-alert billing-alert-success">{success}</div>}

      {/* Generador de cargos */}
      <div className="billing-generate-bar">
        <span className="billing-generate-label">Generar cargos del mes:</span>
        <select
          value={genMonth}
          onChange={(e) => setGenMonth(Number(e.target.value))}
          className="billing-select-sm"
        >
          {MONTHS.map((m, i) => (
            <option key={i + 1} value={i + 1}>{m}</option>
          ))}
        </select>
        <input
          type="number"
          value={genYear}
          onChange={(e) => setGenYear(Number(e.target.value))}
          className="billing-input-sm"
          min={2020}
          max={2100}
        />
        <button
          className="btn-accent"
          onClick={handleGenerate}
          disabled={generating}
          type="button"
        >
          {generating ? 'Generando...' : 'Generar cargos'}
        </button>
      </div>

      {/* Tabla */}
      {loading ? (
        <div className="billing-loading">Cargando configuraciones...</div>
      ) : configs.length === 0 ? (
        <div className="billing-empty">
          No hay configuraciones. Crea una para empezar.
        </div>
      ) : (
        <div className="billing-table-wrap">
          <table className="billing-table">
            <thead>
              <tr>
                <th>Departamento</th>
                <th>Deuda pendiente</th>
                <th>Concepto</th>
                <th>Monto</th>
                <th>Día cobro</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {configs.map((cfg) => {
                const debt = getDeptoDebt(cfg.departamento_id)
                return (
                <tr key={cfg.id}>
                  <td>{getDeptoName(cfg.departamento_id)}</td>
                  <td className="billing-center">
                    {debt > 0
                      ? <span className="billing-badge badge-pending">⚠ ${debt.toFixed(2)}</span>
                      : <span className="billing-badge badge-paid">Al día</span>}
                  </td>
                  <td>{cfg.description}</td>
                  <td className="billing-amount">${cfg.amount.toFixed(2)}</td>
                  <td className="billing-center">Día {cfg.billing_day}</td>
                  <td className="billing-center">
                    <span className={`billing-badge ${cfg.is_active ? 'badge-paid' : 'badge-pending'}`}>
                      {cfg.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="billing-actions">
                    <button className="btn-sm btn-danger" onClick={() => handleDelete(cfg)} type="button">
                      Eliminar
                    </button>
                  </td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="billing-modal-overlay" onClick={closeModal}>
          <div className="billing-modal" onClick={(e) => e.stopPropagation()}>
            <div className="billing-modal-header">
              <h2>Nueva configuración de cuota</h2>
              <button className="billing-modal-close" onClick={closeModal} type="button">✕</button>
            </div>
            <form onSubmit={handleSave} className="billing-modal-body">
              {formError && <div className="billing-alert billing-alert-error">{formError}</div>}

              <label className="billing-field">
                <span>Departamento</span>
                <select name="departamento_id" value={form.departamento_id} onChange={handleFormChange} required>
                  <option value="">Seleccionar...</option>
                  {departamentos
                    .slice()
                    .sort((a, b) => {
                      const ta = a.torre?.nombre || ''
                      const tb = b.torre?.nombre || ''
                      return ta.localeCompare(tb) || a.numero.localeCompare(b.numero, undefined, { numeric: true })
                    })
                    .map((d) => {
                      const debt = getDeptoDebt(d.id)
                      return (
                        <option key={d.id} value={d.id}>
                          Torre {d.torre?.nombre || '?'} — Depto {d.numero}
                          {debt > 0 ? ` ⚠ Deuda: $${debt.toFixed(2)}` : ''}
                        </option>
                      )
                    })}
                </select>
              </label>

              <label className="billing-field">
                <span>Descripción / Concepto</span>
                <input
                  name="description"
                  value={form.description}
                  onChange={handleFormChange}
                  required
                  maxLength={255}
                />
              </label>

              <label className="billing-field">
                <span>Monto mensual ($)</span>
                <input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={form.amount}
                  onChange={handleFormChange}
                  required
                />
              </label>

              <label className="billing-field">
                <span>Día del mes para el cargo (1-28)</span>
                <input
                  name="billing_day"
                  type="number"
                  min="1"
                  max="28"
                  value={form.billing_day}
                  onChange={handleFormChange}
                  required
                />
              </label>

              <label className="billing-field billing-field-row">
                <input
                  name="is_active"
                  type="checkbox"
                  checked={form.is_active}
                  onChange={handleFormChange}
                />
                <span>Configuración activa (se incluye en generaciones automáticas)</span>
              </label>

              <div className="billing-modal-footer">
                <button type="button" className="btn-outline" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
