export default function Topbar({ email }) {
  const username = email ? email.split('@')[0] : ''
  const initial = username ? username[0].toUpperCase() : '?'

  return (
    <header className="topbar-react">
      <div>
        <h1 className="topbar-title-react">Panel de Gestión de Residentes</h1>
      </div>
      <div className="topbar-actions">
        <div className="topbar-user-avatar">
          <div className="topbar-avatar-circle">{initial}</div>
          <span className="topbar-user-react">{username}</span>
        </div>
      </div>
    </header>
  )
}
