import { useEffect, useState } from 'react'
import { getBillsGlobalSummary, getBillsSummary } from '../services/billingApi'

const NOW = new Date()
const CURRENT_MONTH = NOW.getMonth() + 1
const CURRENT_YEAR  = NOW.getFullYear()
const MONTH_NAMES   = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']

function fmt(n) { return n != null ? `$${Number(n).toFixed(2)}` : '—' }

export default function DashboardPage({ users, roles, apiUp, token, onNavigate }) {
  const regularUsers  = users.filter((u) => !u.is_super_admin)
  const superAdmins   = users.filter((u) => u.is_super_admin).length
  const admins        = regularUsers.filter((u) => u.roles?.some((r) => r.name?.toLowerCase() === 'admin')).length
  const withApartment = regularUsers.filter((u) => u.apartment).length
  const withQuota     = regularUsers.filter((u) => u.quota > 0).length

  const [globalSummary, setGlobalSummary] = useState(null)
  const [monthSummary,  setMonthSummary]  = useState(null)

  useEffect(() => {
    if (!token) return
    getBillsGlobalSummary(token).then(setGlobalSummary).catch(() => {})
    getBillsSummary(token, { month: CURRENT_MONTH, year: CURRENT_YEAR }).then(setMonthSummary).catch(() => {})
  }, [token])

  const totalPending = globalSummary?.total_pending ?? null
  const totalCharged = globalSummary?.total_charged ?? null
  const totalPaid    = globalSummary?.total_paid    ?? null
  const monthPending = monthSummary?.total_pending  ?? null
  const monthCharged = monthSummary?.total_charged  ?? null
  const monthPaid    = monthSummary?.total_paid     ?? null
  const prevPending  = totalPending != null && monthPending != null
    ? Math.max(0, totalPending - monthPending) : null
  const monthLabel   = `${MONTH_NAMES[CURRENT_MONTH - 1]} ${CURRENT_YEAR}`

  return (
    <section className="content-grid">

      {/* ── Residentes ───────────────────────────────── */}
      <article
        className="card stat-card-react stat-card-clickable"
        onClick={() => onNavigate?.('users')}
        title="Ver residentes"
        style={{ borderLeft: '3px solid var(--color-danger,#ef4444)'}}
      >
        <p className="muted">Residentes</p>
        <h3>{regularUsers.length}</h3>
        <div className="dash-pills">
          {withQuota     > 0 && <span className="dash-pill">{withQuota} con cuota</span>}
          {withApartment > 0 && <span className="dash-pill">{withApartment} con depto</span>}
        </div>
        <p className="stat-card-cta">Ver residentes →</p>
      </article>

      {/* ── Roles / Admins ───────────────────────────── */}
      <article
        className="card stat-card-react stat-card-clickable"
        onClick={() => onNavigate?.('roles')}
        title="Ver roles"
        style={{ borderLeft: '3px solid var(--color-danger,#ef4444)'}}
      >
        <p className="muted">Administradores</p>
        <h3>{admins + superAdmins}</h3>
        <div className="dash-pills">
          <span className="dash-pill">{admins} admin</span>
          <span className="dash-pill">{superAdmins} super admin</span>
          <span className="dash-pill">{roles.length} roles</span>
        </div>
        <p className="stat-card-cta">Ver roles →</p>
      </article>

      {/* ── Deuda acumulada (todos los meses) ───────── */}
      <article
        className="card stat-card-react stat-card-clickable"
        onClick={() => onNavigate?.('payments')}
        title="Ver pagos"
        style={{ borderLeft: totalPending > 0 ? '3px solid var(--color-danger,#ef4444)' : undefined }}
      >
        <p className="muted">Deuda acumulada total</p>
        <h3 style={{ color: totalPending > 0 ? 'var(--color-danger,#ef4444)' : undefined }}>
          {fmt(totalPending)}
        </h3>
        <div className="dash-pills">
          <span className="dash-pill">Cobrado {fmt(totalCharged)}</span>
          <span className="dash-pill">Recaudado {fmt(totalPaid)}</span>
        </div>
        <p className="stat-card-cta">Ver pagos →</p>
      </article>

      {/* ── Mes actual ───────────────────────────────── */}
      <article
        className="card stat-card-react stat-card-clickable"
        onClick={() => onNavigate?.('payments')}
        title="Ver pagos del mes"
        style={{ borderLeft: '3px solid var(--color-danger,#ef4444)'}}
      >
        <p className="muted">Mes actual — {monthLabel}</p>
        <h3 style={{ color: monthPending > 0 ? 'var(--color-danger,#ef4444)' : undefined }}>
          {fmt(monthPending)}
        </h3>
        <div className="dash-pills">
          <span className="dash-pill">Cobrado {fmt(monthCharged)}</span>
          <span className="dash-pill">Recaudado {fmt(monthPaid)}</span>
        </div>
        {monthSummary && (
          <p className="stat-card-sub">
            {monthSummary.count_pending} sin pago · {monthSummary.count_partial} parciales · {monthSummary.count_paid} pagados
          </p>
        )}
        <p className="stat-card-cta">Ver pagos →</p>
      </article>

      {/* ── Deuda anterior (solo si existe) ─────────── */}
      {prevPending > 0 && (
        <article
          className="card stat-card-react stat-card-clickable"
          onClick={() => onNavigate?.('payments')}
          title="Ver deuda de meses anteriores"
          style={{ borderLeft: '3px solid var(--color-danger,#ef4444)' }}
        >
          <p className="muted">Deuda de meses anteriores</p>
          <h3 style={{ color: 'var(--color-danger,#ef4444)' }}>{fmt(prevPending)}</h3>
          <p className="stat-card-sub">Saldo pendiente arrastrado de meses previos</p>
          <p className="stat-card-cta">Ver pagos →</p>
        </article>
      )}

      {/* ── Pagos sin verificar (solo si existen) ───── */}
      {globalSummary?.pending_verification_count > 0 && (
        <article
          className="card stat-card-react stat-card-clickable"
          onClick={() => onNavigate?.('payments')}
          title="Ir a pagos pendientes de verificación"
          style={{ borderLeft: '3px solid var(--color-warning,#f59e0b)' }}
        >
          <p className="muted">Pagos sin verificar</p>
          <h3 style={{ color: 'var(--color-warning,#f59e0b)' }}>
            {globalSummary.pending_verification_count}
          </h3>
          <p className="stat-card-sub">Requieren revisión manual</p>
          <p className="stat-card-cta">Ir a pagos →</p>
        </article>
      )}

    </section>
  )
}
