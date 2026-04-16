import { useState } from 'react'
import {
  assignRoleToUser,
  createRole,
  deleteRole,
  removeRoleFromUser,
  updateRole,
} from '../services/residentApi'

// ── Role CRUD ────────────────────────────────────────────────────────────────

function RoleFormModal({ role, token, onSaved, onClose }) {
  const isNew = !role?.id
  const [name, setName] = useState(role?.name || '')
  const [description, setDescription] = useState(role?.description || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    setError('')
    try {
      if (isNew) {
        await createRole(token, { name: name.trim(), description: description.trim() || null })
      } else {
        await updateRole(token, role.id, { name: name.trim(), description: description.trim() || null })
      }
      await onSaved()
      onClose()
    } catch (ex) {
      setError(ex.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="billing-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="billing-modal" style={{ maxWidth: 440 }}>
        <div className="billing-modal-header">
          <h2>{isNew ? 'Nuevo rol' : 'Editar rol'}</h2>
          <button className="billing-modal-close" type="button" onClick={onClose}>✕</button>
        </div>
        <div className="billing-modal-body">
          <form onSubmit={handleSubmit} className="inc-form">
            {error && <div className="billing-alert billing-alert-error">{error}</div>}
            <label className="billing-field">
              <span>Nombre del rol *</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
                placeholder="ej: tesorero, vigilancia..."
                maxLength={100}
              />
            </label>
            <label className="billing-field">
              <span>Descripción</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descripción opcional"
                maxLength={255}
              />
            </label>
            <div className="billing-modal-footer">
              <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
              <button type="submit" className="btn-primary" disabled={saving || !name.trim()}>
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

function DeleteRoleModal({ role, token, onDeleted, onClose }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    setSaving(true)
    setError('')
    try {
      await deleteRole(token, role.id)
      await onDeleted()
      onClose()
    } catch (ex) {
      setError(ex.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="billing-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="billing-modal" style={{ maxWidth: 420 }}>
        <div className="billing-modal-header">
          <h2>Eliminar rol</h2>
          <button className="billing-modal-close" type="button" onClick={onClose}>✕</button>
        </div>
        <div className="billing-modal-body">
          <p>
            ¿Eliminar el rol <strong>{role.name}</strong>? Esta acción no se puede deshacer y se
            quitará de todos los usuarios que lo tengan.
          </p>
          {error && <div className="billing-alert billing-alert-error" style={{ marginTop: 8 }}>{error}</div>}
        </div>
        <div className="billing-modal-footer">
          <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn-danger" onClick={handleDelete} disabled={saving}>
            {saving ? 'Eliminando...' : 'Sí, eliminar'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function RolesPage({ roles, users, token, onRolesChange, onUsersChange }) {
  const [editingRole, setEditingRole] = useState(null)  // null=closed, {}=new, {id,...}=editing
  const [deletingRole, setDeletingRole] = useState(null)
  const [assignError, setAssignError] = useState('')
  const [assignLoading, setAssignLoading] = useState(null) // `{userId}-{roleId}`
  const [userSearch, setUserSearch] = useState('')

  async function toggleUserRole(user, role) {
    const key = `${user.id}-${role.id}`
    setAssignLoading(key)
    setAssignError('')
    const hasRole = user.roles.some((r) => r.id === role.id)
    try {
      if (hasRole) {
        await removeRoleFromUser(token, user.id, role.id)
      } else {
        await assignRoleToUser(token, user.id, role.id)
      }
      await onUsersChange()
    } catch (ex) {
      setAssignError(ex.message)
    } finally {
      setAssignLoading(null)
    }
  }

  const filteredUsers = users.filter((u) => {
    if (!userSearch.trim()) return true
    const q = userSearch.toLowerCase()
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.building?.toLowerCase().includes(q) ||
      u.apartment?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="roles-page page-padding">
      {/* ── Gestión de roles ─────────────────────────────────────────── */}
      <section className="card roles-card">
        <div className="billing-page-header">
          <div>
            <h1 className="billing-page-title">Roles</h1>
            <p className="billing-page-subtitle">Crea y administra los roles del sistema</p>
          </div>
          <button className="btn-primary" type="button" onClick={() => setEditingRole({})}>
            + Nuevo rol
          </button>
        </div>

        {roles.length === 0 ? (
          <div className="roles-empty">
            <span style={{ fontSize: 40 }}>🛡️</span>
            <p>No hay roles creados. Crea el primero.</p>
          </div>
        ) : (
          <div className="roles-list">
            {roles.map((role) => {
              const userCount = users.filter((u) => u.roles.some((r) => r.id === role.id)).length
              return (
                <div key={role.id} className="role-row">
                  <div className="role-row-left">
                    <span className="role-row-name">{role.name}</span>
                    <span className="role-row-desc">{role.description || <em className="muted">Sin descripción</em>}</span>
                  </div>
                  <div className="role-row-right">
                    <span className="role-row-count muted">{userCount} usuario{userCount !== 1 ? 's' : ''}</span>
                    <button
                      className="btn-sm btn-outline"
                      type="button"
                      title="Editar rol"
                      onClick={() => setEditingRole(role)}
                    >
                      ✎ Editar
                    </button>
                    <button
                      className="btn-sm btn-danger"
                      type="button"
                      title="Eliminar rol"
                      onClick={() => setDeletingRole(role)}
                    >
                      🗑
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* ── Asignación de roles ───────────────────────────────────────── */}
      <section className="card roles-card">
        <div className="billing-page-header" style={{ marginBottom: '1rem' }}>
          <div>
            <h2 className="billing-page-title" style={{ fontSize: '1.1rem' }}>Asignar roles a usuarios</h2>
            <p className="billing-page-subtitle">Activa o desactiva los roles de cada residente</p>
          </div>
          <div className="roles-search-wrap">
            <input
              className="input roles-search"
              type="search"
              placeholder="Buscar usuario..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>
        </div>

        {assignError && (
          <div className="billing-alert billing-alert-error" style={{ marginBottom: '0.75rem' }}>
            {assignError}
          </div>
        )}

        {roles.length === 0 ? (
          <p className="muted">Crea al menos un rol antes de asignar.</p>
        ) : filteredUsers.length === 0 ? (
          <p className="muted">No se encontraron usuarios.</p>
        ) : (
          <div className="roles-users-list">
            {filteredUsers.map((user) => (
              <div key={user.id} className="roles-user-row">
                <div className="roles-user-info">
                  <span className="roles-user-name">
                    {user.name}
                    {user.is_super_admin && (
                      <span className="billing-badge badge-paid" style={{ marginLeft: 6, fontSize: 10 }}>
                        Super Admin
                      </span>
                    )}
                  </span>
                  <span className="roles-user-email">{user.email}</span>
                  {(user.building || user.apartment) && (
                    <span className="roles-user-loc">
                      {user.building && `Edif. ${user.building}`}
                      {user.building && user.apartment && ' · '}
                      {user.apartment && `Depto ${user.apartment}`}
                    </span>
                  )}
                </div>
                <div className="roles-chips">
                  {roles.map((role) => {
                    const has = user.roles.some((r) => r.id === role.id)
                    const key = `${user.id}-${role.id}`
                    return (
                      <button
                        key={role.id}
                        type="button"
                        className={`roles-chip${has ? ' roles-chip-active' : ''}`}
                        disabled={assignLoading === key}
                        title={has ? `Quitar rol "${role.name}"` : `Asignar rol "${role.name}"`}
                        onClick={() => toggleUserRole(user, role)}
                      >
                        {assignLoading === key ? '…' : has ? '✓' : '+'} {role.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Modals ─────────────────────────────────────────────────────── */}
      {editingRole !== null && (
        <RoleFormModal
          role={editingRole}
          token={token}
          onSaved={onRolesChange}
          onClose={() => setEditingRole(null)}
        />
      )}
      {deletingRole && (
        <DeleteRoleModal
          role={deletingRole}
          token={token}
          onDeleted={onRolesChange}
          onClose={() => setDeletingRole(null)}
        />
      )}
    </div>
  )
}