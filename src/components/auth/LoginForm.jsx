import { useState } from 'react'
import { changePassword, requestPasswordReset } from '../../services/notificationsApi'

// ── Tab: Iniciar sesión ───────────────────────────────────────────────────────
function LoginTab({ onSubmit, error, loading, onSwitchMode }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    await onSubmit(email, password)
  }

  return (
    <form className="card login-form-card" onSubmit={handleSubmit}>
      {/* <p className="login-form-kicker">Acceso administrativo</p> */}
      <h2 className="card-title">Iniciar sesión</h2>
      <p className="card-subtitle">Uso exclusivo para cuentas autorizadas.</p>

      {/* <label className="label">Email corporativo</label> */}
      <input className="input input-login" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

      {/* <label className="label">Contraseña</label> */}
      <input className="input input-login" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />

      {error ? <p className="error-text login-error-box">{error}</p> : null}

      <button className="btn-primary login-submit" type="submit" disabled={loading}>
        {loading ? 'Validando acceso...' : 'Entrar al panel'}
      </button>

      <div className="login-alt-links">
        <button type="button" className="login-link-btn" onClick={() => onSwitchMode('change')}>
          Cambiar contraseña
        </button>
        <span className="login-link-sep">·</span>
        <button type="button" className="login-link-btn" onClick={() => onSwitchMode('request')}>
          Olvidé mi contraseña
        </button>
      </div>
    </form>
  )
}

// ── Tab: Cambiar contraseña ───────────────────────────────────────────────────
function ChangePasswordTab({ onBack }) {
  const [email, setEmail] = useState('')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [isError, setIsError] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (next !== confirm) { setMsg('Las contraseñas nuevas no coinciden.'); setIsError(true); return }
    if (next.length < 6) { setMsg('La contraseña nueva debe tener mínimo 6 caracteres.'); setIsError(true); return }
    setBusy(true); setMsg(''); setIsError(false)
    try {
      const res = await changePassword(email, current, next)
      setMsg(res.detail || 'Contraseña actualizada.')
      setIsError(false)
    } catch (err) {
      setMsg(err.message)
      setIsError(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card login-form-card" onSubmit={handleSubmit}>
      <p className="login-form-kicker">Seguridad</p>
      <h2 className="card-title">Cambiar contraseña</h2>
      <p className="card-subtitle">Ingresa tu contraseña actual para actualizarla.</p>

      <label className="label">Email</label>
      <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

      <label className="label">Contraseña actual</label>
      <input className="input" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required />

      <label className="label">Nueva contraseña</label>
      <input className="input" type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={6} />

      <label className="label">Confirmar nueva contraseña</label>
      <input className="input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={6} />

      {msg && (
        <p className={isError ? 'error-text login-error-box' : 'login-success-box'}>{msg}</p>
      )}

      <button className="btn-primary login-submit" type="submit" disabled={busy}>
        {busy ? 'Actualizando...' : 'Actualizar contraseña'}
      </button>

      <div className="login-alt-links">
        <button type="button" className="login-link-btn" onClick={onBack}>← Volver al login</button>
      </div>
    </form>
  )
}

// ── Tab: Olvidé contraseña (genera notificación) ─────────────────────────────
function RequestResetTab({ onBack }) {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await requestPasswordReset(email, message)
      setDone(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className="card login-form-card">
        <p className="login-form-kicker">Solicitud enviada</p>
        <h2 className="card-title">✓ Solicitud recibida</h2>
        <p className="card-subtitle">Un administrador revisará tu solicitud y restablecerá tu contraseña a la brevedad.</p>
        <button type="button" className="btn-outline login-submit" onClick={onBack}>← Volver al login</button>
      </div>
    )
  }

  return (
    <form className="card login-form-card" onSubmit={handleSubmit}>
      <p className="login-form-kicker">Recuperación</p>
      <h2 className="card-title">Olvidé mi contraseña</h2>
      <p className="card-subtitle">Se enviará una solicitud a los administradores para restablecer tu acceso.</p>

      <label className="label">Email de tu cuenta</label>
      <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

      <label className="label" style={{ marginTop: '0.5rem' }}>Mensaje (opcional)</label>
      <textarea
        className="input"
        rows={3}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Ej: perdí acceso a mi dispositivo..."
        style={{ resize: 'vertical' }}
      />

      {error && <p className="error-text login-error-box">{error}</p>}

      <button className="btn-primary login-submit" type="submit" disabled={busy}>
        {busy ? 'Enviando...' : 'Enviar solicitud'}
      </button>

      <div className="login-alt-links">
        <button type="button" className="login-link-btn" onClick={onBack}>← Volver al login</button>
      </div>
    </form>
  )
}

// ── Root component ────────────────────────────────────────────────────────────
export default function LoginForm({ onSubmit, error, loading }) {
  const [mode, setMode] = useState('login') // 'login' | 'change' | 'request'

  return (
    <div className="login-wrapper-react">
      <section className="login-enterprise-shell">
        {/* <aside className="login-brand-panel">
          <div className="login-brand-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 9.5L12 4l9 5.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z" />
              <path d="M9.5 21v-6h5v6" />
            </svg>
          </div>
          <h1 className="login-brand-title">Resident Manager</h1>
          <p className="login-brand-text">
            Plataforma corporativa para administración, control operativo y trazabilidad de residentes.
          </p>
          <ul className="login-brand-list">
            <li><span className="brand-list-icon" aria-hidden="true">🛡️</span>Seguridad centralizada por roles</li>
            <li><span className="brand-list-icon" aria-hidden="true">📊</span>Panel de gestión unificado</li>
            <li><span className="brand-list-icon" aria-hidden="true">⚡</span>Operación rápida y auditable</li>
          </ul>
        </aside> */}

        {mode === 'login' && (
          <LoginTab onSubmit={onSubmit} error={error} loading={loading} onSwitchMode={setMode} />
        )}
        {mode === 'change' && (
          <ChangePasswordTab onBack={() => setMode('login')} />
        )}
        {mode === 'request' && (
          <RequestResetTab onBack={() => setMode('login')} />
        )}
      </section>
    </div>
  )
}
