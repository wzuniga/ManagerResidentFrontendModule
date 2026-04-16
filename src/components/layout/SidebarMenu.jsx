const MENU_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', adminOnly: true },
  { key: 'users', label: 'Residentes', adminOnly: true },
  { key: 'condominio', label: 'Condominio', adminOnly: true },
  { key: 'roles', label: 'Roles', superAdminOnly: true },
  { key: 'fee-configs', label: 'Cuotas Config', adminOnly: true },
  { key: 'payments', label: 'Pagos', adminOnly: true },
  { key: 'announcements', label: 'Anuncios', adminOnly: true },
  { key: 'reglamento', label: 'Reglamento', adminOnly: true },
  { key: 'notifications', label: 'Notificaciones', adminOnly: true },
  { key: 'backend', label: 'Backend', superAdminOnly: true },
]

function MenuIcon({ itemKey }) {
  if (itemKey === 'dashboard') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#48607e" strokeWidth="1.8" aria-hidden="true">
        <path d="M3 10.5L12 4l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5z" />
      </svg>
    )
  }

  if (itemKey === 'condominio') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#48607e" strokeWidth="1.8" aria-hidden="true">
        <rect x="3" y="10" width="18" height="11" rx="1" />
        <path d="M9 21V14h6v7" />
        <path d="M3 10l9-7 9 7" />
      </svg>
    )
  }

  if (itemKey === 'users') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#48607e" strokeWidth="1.8" aria-hidden="true">
        <circle cx="9" cy="8" r="3" />
        <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
        <circle cx="17" cy="9" r="2.2" />
        <path d="M14.5 19a4.5 4.5 0 0 1 6 0" />
      </svg>
    )
  }

  if (itemKey === 'roles') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#48607e" strokeWidth="1.8" aria-hidden="true">
        <path d="M12 3l7 3v5c0 5-3.2 8.6-7 10-3.8-1.4-7-5-7-10V6l7-3z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    )
  }

  if (itemKey === 'fee-configs') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#48607e" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v1m0 8v1m-4-5h8" />
        <path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.8-2.5 2.5-2.5 4" />
      </svg>
    )
  }

  if (itemKey === 'payments') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#48607e" strokeWidth="1.8" aria-hidden="true">
        <rect x="2" y="6" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
        <path d="M6 15h4" />
      </svg>
    )
  }

  if (itemKey === 'announcements') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#48607e" strokeWidth="1.8" aria-hidden="true">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        <path d="M8 10h8M8 14h5" />
      </svg>
    )
  }

  if (itemKey === 'reglamento') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#48607e" strokeWidth="1.8" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="9" y1="13" x2="15" y2="13" />
        <line x1="9" y1="17" x2="13" y2="17" />
      </svg>
    )
  }

  if (itemKey === 'notifications') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#48607e" strokeWidth="1.8" aria-hidden="true">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="#48607e" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M7 9h10M7 12h6M7 15h4" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="#48607e" strokeWidth="1.8" aria-hidden="true">
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="M14 16l4-4-4-4" />
      <path d="M18 12H9" />
    </svg>
  )
}

export default function SidebarMenu({
  activeItem,
  onSelect,
  isOpen,
  onClose,
  isCollapsed,
  onToggleCollapse,
  onLogout,
  notificationCount = 0,
  isAdmin = false,
  isSuperAdmin = false,
}) {
  return (
    <aside className={`sidebar ${isOpen ? 'sidebar-open' : 'sidebar-closed'} ${isCollapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="sidebar-header">
        <h2 className="sidebar-title">Manager</h2>
        <div className="sidebar-header-actions">
          <button
            className="sidebar-collapse"
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expandir menú lateral' : 'Reducir menú lateral'}
            title={isCollapsed ? 'Expandir menú lateral' : 'Reducir menú lateral'}
          >
            {isCollapsed ? '»' : '«'}
          </button>
          <button className="sidebar-close" type="button" onClick={onClose} aria-label="Cerrar menú">
            ✕
          </button>
        </div>
      </div>
      <nav className="sidebar-nav">
        {MENU_ITEMS.filter((item) => {
          // 'Residentes' solo para admin/super_admin y solo en dashboard o si está activo
          if (item.key === 'users') {
            if (!(isAdmin || isSuperAdmin)) return false;
            // if (activeItem !== 'dashboard' && activeItem !== 'users') return false;
          }
          if (item.superAdminOnly) return isSuperAdmin;
          if (item.adminOnly) return isAdmin;
          return true;
        }).map((item) => (
          <button
            key={item.key}
            className={`menu-item ${activeItem === item.key ? 'menu-item-active' : ''}`}
            onClick={() => onSelect(item.key)}
            type="button"
            title={item.label}
            aria-label={item.label}
          >
            <span className="menu-item-icon" aria-hidden="true">
              <MenuIcon itemKey={item.key} />
            </span>
            <span className="menu-item-label">{item.label}</span>
            {item.key === 'notifications' && notificationCount > 0 && (
              <span className="sidebar-notif-badge">{notificationCount}</span>
            )}
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button className="menu-item menu-item-logout" type="button" onClick={onLogout} title="Cerrar sesión">
          <span className="menu-item-icon" aria-hidden="true">
            <LogoutIcon />
          </span>
          <span className="menu-item-label">Cerrar sesión</span>
        </button>
      </div>
    </aside>
  )
}
