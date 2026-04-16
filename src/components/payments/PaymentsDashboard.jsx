import { useEffect, useRef, useState } from 'react'
import {
  deletePayment,
  downloadBillsExcel,
  getBills,
  getBillsSummary,
  getPendingVerification,
  payBill,
  verifyPayment,
} from '../../services/billingApi'

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const STATUS_LABEL = { pending: 'Pendiente', partial: 'Parcial', paid: 'Pagado' }
const STATUS_BADGE = { pending: 'badge-pending', partial: 'badge-partial', paid: 'badge-paid' }
const SOURCE_LABEL = { manual: 'Manual', system: 'Sistema' }

function SummaryCard({ title, value, sub, accent }) {
  return (
    <div className={`billing-summary-card ${accent ? 'billing-summary-card-accent' : ''}`}>
      <div className="billing-summary-value">{value}</div>
      <div className="billing-summary-title">{title}</div>
      {sub && <div className="billing-summary-sub">{sub}</div>}
    </div>
  )
}

export default function PaymentsDashboard({ token, departamentos = [] }) {
  const today = new Date()
  const [month, setMonth] = useState(today.getMonth() + 1)
  const [year, setYear] = useState(today.getFullYear())
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')

  const [summary, setSummary] = useState(null)
  const [bills, setBills] = useState([])
  const [pendingVerif, setPendingVerif] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Panel de detalle (historial de abonos de un cargo)
  const [detailBill, setDetailBill] = useState(null)

  // Modal de pago
  const [payModal, setPayModal] = useState(null) // bill object
  const [payForm, setPayForm] = useState({ amount: '', notes: '', source: 'manual', image_base64: null })
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState('')
  const fileInputRef = useRef(null)

  // Tab: cargos | pendientes de verificación
  const [tab, setTab] = useState('bills')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [sumData, billsData, pendingData] = await Promise.all([
        getBillsSummary(token, { month, year }),
        getBills(token, { month, year, status: statusFilter || undefined }),
        getPendingVerification(token),
      ])
      setSummary(sumData)
      setBills(billsData)
      setPendingVerif(pendingData)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [month, year, statusFilter]) // eslint-disable-line

  function flash(msg) {
    setSuccess(msg)
    setTimeout(() => setSuccess(''), 4000)
  }

  function getDeptoName(deptoId) {
    const d = departamentos.find((d) => d.id === Number(deptoId))
    return d ? `Depto ${d.numero} — Torre ${d.torre?.nombre || '?'}` : `#${deptoId}`
  }

  // ── Pago ─────────────────────────────────────────────────────────────────

  function openPayModal(bill) {
    const remaining = bill.amount - bill.amount_paid
    setPayForm({
      amount: remaining.toFixed(2),
      notes: '',
      source: 'manual',
      image_base64: null,
    })
    setPayError('')
    setPayModal(bill)
  }

  function handlePayFormChange(e) {
    const { name, value } = e.target
    setPayForm((prev) => ({ ...prev, [name]: value }))
  }

  function handleImageChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      setPayForm((prev) => ({ ...prev, image_base64: ev.target.result }))
    }
    reader.readAsDataURL(file)
  }

  async function handlePay(e) {
    e.preventDefault()
    setPaying(true)
    setPayError('')
    try {
      await payBill(token, payModal.id, {
        amount: parseFloat(payForm.amount),
        notes: payForm.notes || undefined,
        source: payForm.source,
        image_base64: payForm.image_base64 || undefined,
      })
      flash(
        payForm.source === 'manual'
          ? 'Pago registrado y aplicado correctamente.'
          : 'Pago del sistema registrado. Pendiente de verificación.'
      )
      setPayModal(null)
      load()
    } catch (e) {
      setPayError(e.message)
    } finally {
      setPaying(false)
    }
  }

  // ── Verificar abono ───────────────────────────────────────────────────────

  async function handleVerify(paymentId) {
    try {
      await verifyPayment(token, paymentId)
      flash('Abono verificado. La deuda ha sido actualizada.')
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  // ── Eliminar abono ────────────────────────────────────────────────────────

  async function handleDeletePayment(paymentId) {
    if (!window.confirm('¿Eliminar este abono? Si estaba verificado se recalculará la deuda.')) return
    try {
      await deletePayment(token, paymentId)
      flash('Abono eliminado.')
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  // ── Excel ─────────────────────────────────────────────────────────────────

  async function handleExcel() {
    try {
      await downloadBillsExcel(token, { month, year, status: statusFilter || undefined })
    } catch (e) {
      setError(e.message)
    }
  }

  // ── Filtrado local por nombre ─────────────────────────────────────────────

  const filteredBills = bills.filter((b) => {
    if (!search) return true
    const name = getDeptoName(b.departamento_id).toLowerCase()
    return name.includes(search.toLowerCase())
  })

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="billing-page page-padding">
      {/* Header */}
      <div className="billing-page-header">
        <div>
          <h1 className="billing-page-title">Dashboard de pagos</h1>
          <p className="billing-page-subtitle">Seguimiento de cargos y abonos por departamento.</p>
        </div>
        <button className="btn-accent" onClick={handleExcel} type="button">
          ↓ Descargar Excel
        </button>
      </div>

      {error && <div className="billing-alert billing-alert-error">{error}</div>}
      {success && <div className="billing-alert billing-alert-success">{success}</div>}

      {/* Filtros */}
      <div className="billing-filters">
        <select className="billing-select-sm" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
          {MONTHS.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
        </select>
        <input
          type="number" min={2020} max={2100} value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="billing-input-sm"
        />
        <select className="billing-select-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Todos los estados</option>
          <option value="pending">Pendiente</option>
          <option value="partial">Parcial</option>
          <option value="paid">Pagado</option>
        </select>
        <input
          className="billing-input-sm billing-search"
          placeholder="Buscar departamento..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Cards de resumen */}
      {summary && !loading && (
        <div className="billing-summary-grid">
          <SummaryCard title="Total cobrado" value={`$${summary.total_charged.toFixed(2)}`} sub={`${summary.total_bills} cargo(s)`} />
          <SummaryCard title="Total recaudado" value={`$${summary.total_paid.toFixed(2)}`} accent />
          <SummaryCard title="Total pendiente" value={`$${summary.total_pending.toFixed(2)}`} />
          <SummaryCard title="Pagados" value={summary.count_paid} sub="cargos" accent />
          <SummaryCard title="Parcial" value={summary.count_partial} sub="cargos" />
          <SummaryCard title="Sin pago" value={summary.count_pending} sub="cargos" />
          {summary.pending_verification_count > 0 && (
            <SummaryCard
              title="Por verificar"
              value={summary.pending_verification_count}
              sub="abonos del sistema"
              accent
            />
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="billing-tabs">
        <button
          className={`billing-tab ${tab === 'bills' ? 'billing-tab-active' : ''}`}
          onClick={() => setTab('bills')}
          type="button"
        >
          Cargos del mes
        </button>
        <button
          className={`billing-tab ${tab === 'verify' ? 'billing-tab-active' : ''}`}
          onClick={() => setTab('verify')}
          type="button"
        >
          Pendientes de verificar
          {pendingVerif.length > 0 && (
            <span className="billing-tab-badge">{pendingVerif.length}</span>
          )}
        </button>
      </div>

      {/* Tab: Cargos */}
      {tab === 'bills' && (
        loading ? (
          <div className="billing-loading">Cargando cargos...</div>
        ) : filteredBills.length === 0 ? (
          <div className="billing-empty">No hay cargos para este período.</div>
        ) : (
          <div className="billing-table-wrap">
            <table className="billing-table">
              <thead>
                <tr>
                  <th>Departamento</th>
                  <th>Concepto</th>
                  <th>Total</th>
                  <th>Pagado</th>
                  <th>Pendiente</th>
                  <th>Estado</th>
                  <th>Vencimiento</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredBills.map((bill) => {
                  const pending = bill.amount - bill.amount_paid
                  return (
                    <tr key={bill.id}>
                      <td>{getDeptoName(bill.departamento_id)}</td>
                      <td>{bill.concept}</td>
                      <td className="billing-amount">${bill.amount.toFixed(2)}</td>
                      <td className="billing-amount billing-paid">${bill.amount_paid.toFixed(2)}</td>
                      <td className="billing-amount billing-debt">${Math.max(pending, 0).toFixed(2)}</td>
                      <td>
                        <span className={`billing-badge ${STATUS_BADGE[bill.status]}`}>
                          {STATUS_LABEL[bill.status]}
                        </span>
                      </td>
                      <td>{bill.due_date}</td>
                      <td className="billing-actions">
                        {bill.status !== 'paid' && (
                          <button className="btn-sm btn-primary" onClick={() => openPayModal(bill)} type="button">
                            Abonar
                          </button>
                        )}
                        <button
                          className="btn-sm btn-outline"
                          onClick={() => setDetailBill(detailBill?.id === bill.id ? null : bill)}
                          type="button"
                        >
                          {detailBill?.id === bill.id ? 'Ocultar' : 'Historial'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {/* Historial de abonos inline */}
            {detailBill && (
              <div className="billing-detail-panel">
                <h3 className="billing-detail-title">
                  Abonos de {getDeptoName(detailBill.departamento_id)} — {detailBill.concept}
                </h3>
                {detailBill.payments.length === 0 ? (
                  <p className="billing-empty">Sin abonos registrados.</p>
                ) : (
                  <table className="billing-table billing-table-sm">
                    <thead>
                      <tr>
                        <th>Monto</th>
                        <th>Origen</th>
                        <th>Verificado</th>
                        <th>Fecha</th>
                        <th>Notas</th>
                        <th>Comprobante</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailBill.payments.map((p) => (
                        <tr key={p.id}>
                          <td className="billing-amount">${p.amount.toFixed(2)}</td>
                          <td>
                            <span className={`billing-badge ${p.source === 'manual' ? 'badge-paid' : 'badge-partial'}`}>
                              {SOURCE_LABEL[p.source]}
                            </span>
                          </td>
                          <td>
                            <span className={`billing-badge ${p.is_verified ? 'badge-paid' : 'badge-pending'}`}>
                              {p.is_verified ? 'Sí' : 'Pendiente'}
                            </span>
                          </td>
                          <td>{new Date(p.paid_at).toLocaleDateString()}</td>
                          <td>{p.notes || '—'}</td>
                          <td>
                            {p.image_base64 ? (
                              <a href={p.image_base64} target="_blank" rel="noreferrer" className="billing-img-link">
                                Ver imagen
                              </a>
                            ) : '—'}
                          </td>
                          <td className="billing-actions">
                            <button
                              className="btn-sm btn-danger"
                              onClick={() => handleDeletePayment(p.id)}
                              type="button"
                            >
                              Eliminar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        )
      )}

      {/* Tab: pendientes de verificación */}
      {tab === 'verify' && (
        pendingVerif.length === 0 ? (
          <div className="billing-empty">No hay abonos pendientes de verificación.</div>
        ) : (
          <div className="billing-table-wrap">
            <table className="billing-table">
              <thead>
                <tr>
                  <th>ID Cargo</th>
                  <th>Monto</th>
                  <th>Fecha</th>
                  <th>Notas</th>
                  <th>Comprobante</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {pendingVerif.map((p) => (
                  <tr key={p.id}>
                    <td>#{p.bill_id}</td>
                    <td className="billing-amount">${p.amount.toFixed(2)}</td>
                    <td>{new Date(p.paid_at).toLocaleDateString()}</td>
                    <td>{p.notes || '—'}</td>
                    <td>
                      {p.image_base64 ? (
                        <a href={p.image_base64} target="_blank" rel="noreferrer" className="billing-img-link">
                          Ver imagen
                        </a>
                      ) : '—'}
                    </td>
                    <td className="billing-actions">
                      <button
                        className="btn-sm btn-primary"
                        onClick={() => handleVerify(p.id)}
                        type="button"
                      >
                        Verificar
                      </button>
                      <button
                        className="btn-sm btn-danger"
                        onClick={() => handleDeletePayment(p.id)}
                        type="button"
                      >
                        Rechazar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Modal de pago */}
      {payModal && (
        <div className="billing-modal-overlay" onClick={() => setPayModal(null)}>
          <div className="billing-modal" onClick={(e) => e.stopPropagation()}>
            <div className="billing-modal-header">
              <h2>Registrar abono</h2>
              <button className="billing-modal-close" onClick={() => setPayModal(null)} type="button">✕</button>
            </div>
            <form onSubmit={handlePay} className="billing-modal-body">
              {payError && <div className="billing-alert billing-alert-error">{payError}</div>}

              <div className="billing-pay-info">
                <span><strong>Departamento:</strong> {getDeptoName(payModal.departamento_id)}</span>
                <span><strong>Concepto:</strong> {payModal.concept}</span>
                <span><strong>Total:</strong> ${payModal.amount.toFixed(2)}</span>
                <span><strong>Ya pagado:</strong> ${payModal.amount_paid.toFixed(2)}</span>
                <span><strong>Pendiente:</strong> ${(payModal.amount - payModal.amount_paid).toFixed(2)}</span>
              </div>

              <label className="billing-field">
                <span>Monto del abono ($)</span>
                <input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={payModal.amount - payModal.amount_paid}
                  value={payForm.amount}
                  onChange={handlePayFormChange}
                  required
                />
              </label>

              <label className="billing-field">
                <span>Origen del pago</span>
                <select name="source" value={payForm.source} onChange={handlePayFormChange}>
                  <option value="manual">Manual (verificado automáticamente)</option>
                  <option value="system">Sistema externo (requiere verificación)</option>
                </select>
              </label>

              {payForm.source === 'system' && (
                <div className="billing-alert billing-alert-warning">
                  Los pagos del sistema quedan pendientes de verificación y no reducen la deuda hasta ser verificados.
                </div>
              )}

              <label className="billing-field">
                <span>Notas (opcional)</span>
                <textarea
                  name="notes"
                  value={payForm.notes}
                  onChange={handlePayFormChange}
                  rows={2}
                  maxLength={500}
                />
              </label>

              <label className="billing-field">
                <span>Comprobante de pago (imagen — se guarda en base64)</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleImageChange}
                  className="billing-file-input"
                />
                {payForm.image_base64 && (
                  <span className="billing-img-preview">✓ Imagen adjunta</span>
                )}
              </label>

              <div className="billing-modal-footer">
                <button type="button" className="btn-outline" onClick={() => setPayModal(null)}>Cancelar</button>
                <button type="submit" className="btn-primary" disabled={paying}>
                  {paying ? 'Registrando...' : 'Registrar abono'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
