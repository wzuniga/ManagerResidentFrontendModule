import { useEffect, useMemo, useState } from 'react'
import LoginForm from './components/auth/LoginForm'
import SidebarMenu from './components/layout/SidebarMenu'
import Topbar from './components/layout/Topbar'
import PaymentsConfig from './components/payments/PaymentsConfig'
import PaymentsDashboard from './components/payments/PaymentsDashboard'
import { TOKEN_EXPIRES_AT_KEY, TOKEN_MAX_AGE_MS, TOKEN_STORAGE_KEY } from './config'
import AnnouncementsAdminPage from './pages/AnnouncementsAdminPage'
import BackendPage from './pages/BackendPage'
import CondominioPage from './pages/CondominioPage'
import DashboardPage from './pages/DashboardPage'
import NotificationsPage from './pages/NotificationsPage'
import ReglamentoPage from './pages/ReglamentoPage'
import ResidentBoardPage from './pages/ResidentBoardPage'
import RolesPage from './pages/RolesPage'
import UsersPage from './pages/UsersPage'
import { getApiStatus, getMe, getRoles, getUsers, login, getDepartamentos } from './services/residentApi'
import { getNotificationCount } from './services/notificationsApi'

function getValidStoredToken() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  const expiresAtRaw = localStorage.getItem(TOKEN_EXPIRES_AT_KEY)
  const expiresAt = expiresAtRaw ? Number(expiresAtRaw) : 0

  if (!token || !expiresAt || Number.isNaN(expiresAt) || Date.now() >= expiresAt) {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    localStorage.removeItem(TOKEN_EXPIRES_AT_KEY)
    return null
  }

  return token
}

function storeTokenWith24hExpiry(token) {
  const expiresAt = Date.now() + TOKEN_MAX_AGE_MS
  localStorage.setItem(TOKEN_STORAGE_KEY, token)
  localStorage.setItem(TOKEN_EXPIRES_AT_KEY, String(expiresAt))
}

function clearStoredToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(TOKEN_EXPIRES_AT_KEY)
}

const initialToken = getValidStoredToken()

export default function App() {
  const [token, setToken] = useState(initialToken)
  const [isBootstrapping, setIsBootstrapping] = useState(Boolean(initialToken))
  const [me, setMe] = useState(null)
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [departamentos, setDepartamentos] = useState([])
  const [apiUp, setApiUp] = useState(false)
  const [activeItem, setActiveItem] = useState('dashboard')
  const [loading, setLoading] = useState(false)
  const [authError, setAuthError] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false)
  const [notificationCount, setNotificationCount] = useState(0)

  // Poll notification count every 60 s
  useEffect(() => {
    if (!token) return
    function fetchCount() {
      getNotificationCount(token).then((d) => setNotificationCount(d.unresolved)).catch(() => {})
    }
    fetchCount()
    const interval = setInterval(fetchCount, 60_000)
    return () => clearInterval(interval)
  }, [token])

  async function hydrateDashboard(currentToken) {
    const [meData, apiStatus] = await Promise.all([
      getMe(currentToken),
      getApiStatus().catch(() => false),
    ])

    setMe(meData)
    setApiUp(Boolean(apiStatus))

    // Solo cargar datos pesados para admins
    const isAdminUser = meData.is_super_admin ||
      (meData.roles || []).some((r) => r.name.toLowerCase() === 'admin')

    if (isAdminUser) {
      const [usersData, rolesData, deptosData] = await Promise.all([
        getUsers(currentToken),
        getRoles(currentToken),
        getDepartamentos(currentToken),
      ])
      setUsers(usersData)
      setRoles(rolesData)
      setDepartamentos(deptosData)
    }
  }

  useEffect(() => {
    if (!token) {
      setIsBootstrapping(false)
      return
    }

    setIsBootstrapping(true)

    hydrateDashboard(token)
      .catch((error) => {
        setAuthError(error.message)
        clearStoredToken()
        setToken(null)
        setMe(null)
      })
      .finally(() => {
        setIsBootstrapping(false)
      })
  }, [token])

  async function handleLogin(email, password) {
    setLoading(true)
    setAuthError('')
    try {
      const auth = await login(email, password)
      storeTokenWith24hExpiry(auth.access_token)
      setIsBootstrapping(true)
      setToken(auth.access_token)
    } catch (error) {
      setAuthError(error.message)
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    clearStoredToken()
    setToken(null)
    setIsBootstrapping(false)
    setMe(null)
    setUsers([])
    setRoles([])
    setDepartamentos([])
    setActiveItem('dashboard')
    setMobileMenuOpen(false)
  }

  function handleSelectMenuItem(itemKey) {
    setActiveItem(itemKey)
    setMobileMenuOpen(false)
  }

  const content = useMemo(() => {
    switch (activeItem) {
      case 'users': {
        const visibleUsers = me.is_super_admin ? users : users.filter((u) => !u.is_super_admin)
        return (
          <UsersPage
            users={visibleUsers}
            token={token}
            departamentos={departamentos}
            onRefresh={() => {
              getUsers(token).then(setUsers).catch(() => {})
              getDepartamentos(token).then(setDepartamentos).catch(() => {})
            }}
          />
        )
      }
      case 'condominio':
        return (
          <CondominioPage
            token={token}
            onDeptosChange={() => getDepartamentos(token).then(setDepartamentos).catch(() => {})}
          />
        )
      case 'roles':
        return (
          <RolesPage
            roles={roles}
            users={users}
            token={token}
            onRolesChange={() => getRoles(token).then(setRoles).catch(() => {})}
            onUsersChange={() => getUsers(token).then(setUsers).catch(() => {})}
          />
        )
      case 'backend':
        return <BackendPage apiUp={apiUp} />
      case 'fee-configs':
        return <PaymentsConfig token={token} departamentos={departamentos} />
      case 'payments':
        return <PaymentsDashboard token={token} departamentos={departamentos} />
      case 'announcements':
        return <AnnouncementsAdminPage token={token} />
      case 'reglamento':
        return <ReglamentoPage />
      case 'notifications':
        return <NotificationsPage token={token} />
      default:
        return <DashboardPage users={users} roles={roles} apiUp={apiUp} token={token} onNavigate={setActiveItem} />
    }
  }, [activeItem, apiUp, departamentos, roles, token, users])

  if (isBootstrapping) {
    return (
      <div className="app-loader-screen" role="status" aria-live="polite" aria-busy="true">
        <div className="app-loader-card">
          <div className="app-loader-spinner" aria-hidden="true" />
          <h2>Validando sesión</h2>
          <p>Cargando información inicial del panel...</p>
        </div>
      </div>
    )
  }

  if (!token || !me) {
    return <LoginForm onSubmit={handleLogin} error={authError} loading={loading} />
  }

  // Residentes sin rol → solo ven el tablón de anuncios
  const isAdmin = me.is_super_admin || (me.roles || []).some((r) => r.name.toLowerCase() === 'admin')
  if (!isAdmin) {
    return <ResidentBoardPage onLogout={handleLogout} token={token} me={me} />
  }

  return (
    <div className={`app-shell ${desktopSidebarCollapsed ? 'app-shell-collapsed' : ''}`}>
      <nav className="mobile-top-nav" aria-label="Navegación principal móvil">
        <button
          className="mobile-nav-btn"
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Abrir o cerrar menú"
          aria-expanded={mobileMenuOpen}
        >
          ☰
        </button>
        <span className="mobile-top-title">ADMINISTRACION</span>
        <button className="mobile-nav-btn" type="button" onClick={handleLogout} aria-label="Cerrar sesión">
          ⎋
        </button>
      </nav>

      <div
        className={`sidebar-backdrop ${mobileMenuOpen ? 'sidebar-backdrop-open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />
      <SidebarMenu
        activeItem={activeItem}
        onSelect={handleSelectMenuItem}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        isCollapsed={desktopSidebarCollapsed}
        onToggleCollapse={() => setDesktopSidebarCollapsed((prev) => !prev)}
        onLogout={handleLogout}
        notificationCount={notificationCount}
        isAdmin={isAdmin}
        isSuperAdmin={me.is_super_admin}
      />
      <main className="main-area">
        {/* {activeItem === 'dashboard' && <Topbar email={me.email} />} */}
        <Topbar email={me.email} />
        {content}
      </main>
    </div>
  )
}
