import { useState, useRef, useEffect } from 'react'

function FilterIcon({ active }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={active ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      width="13"
      height="13"
    >
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  )
}

function FilterPopover({ pos, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    function onMouseDown(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', onMouseDown)
    return () => document.removeEventListener('mousedown', onMouseDown)
  }, [onClose])

  return (
    <div
      ref={ref}
      className="column-filter-popover"
      style={{ top: pos.top, left: pos.left, maxHeight: pos.maxHeight }}
    >
      {children}
    </div>
  )
}

function TextFilter({ filterState, onChange }) {
  const { mode, value } = filterState
  return (
    <>
      <div className="cfp-mode-row">
        <button
          type="button"
          className={`cfp-mode-btn${mode === 'contains' ? ' active' : ''}`}
          onClick={() => onChange({ mode: 'contains', value })}
        >Contiene</button>
        <button
          type="button"
          className={`cfp-mode-btn${mode === 'equals' ? ' active' : ''}`}
          onClick={() => onChange({ mode: 'equals', value })}
        >Igual a</button>
      </div>
      <input
        className="cfp-input"
        type="text"
        placeholder={mode === 'contains' ? 'Escriba para filtrar...' : 'Valor exacto...'}
        value={value}
        onChange={(e) => onChange({ mode, value: e.target.value })}
        autoFocus
      />
    </>
  )
}

function BuildingFilter({ buildings, filterState, onChange }) {
  const selected = filterState.selected || []
  function toggle(b) {
    const next = selected.includes(b) ? selected.filter((x) => x !== b) : [...selected, b]
    onChange({ selected: next })
  }
  return (
    <>
      <p className="cfp-label">Edificios</p>
      <div className="cfp-checkbox-list">
        {buildings.length === 0 && <span className="cfp-empty">Sin edificios registrados</span>}
        {buildings.map((b) => (
          <label key={b} className="cfp-checkbox-row">
            <input
              type="checkbox"
              checked={selected.includes(b)}
              onChange={() => toggle(b)}
            />
            <span>{b}</span>
          </label>
        ))}
      </div>
      {selected.length > 0 && (
        <button type="button" className="cfp-clear" onClick={() => onChange({ selected: [] })}>Limpiar</button>
      )}
    </>
  )
}

function ActionMenu({ user, onEdit, onResetPassword, resettingId }) {
  const [open, setOpen] = useState(false)
  const wrapper = useRef(null)

  useEffect(() => {
    if (!open) return

    function handleClickOutside(e) {
      if (wrapper.current && !wrapper.current.contains(e.target)) {
        setOpen(false)
      }
    }

    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [open])

  return (
    <div className="action-menu-wrapper" ref={wrapper}>
      <button
        className="action-menu-trigger"
        onClick={() => setOpen(!open)}
        title="Más opciones"
        type="button"
      >
        •••
      </button>
      {open && (
        <div className="action-menu-dropdown">
          {onEdit && (
            <button
              className="action-menu-item"
              type="button"
              onClick={() => { onEdit(user); setOpen(false) }}
            >
              ✏️ Editar
            </button>
          )}
          {onResetPassword && (
            <button
              className="action-menu-item"
              type="button"
              disabled={resettingId === user.id}
              onClick={() => { onResetPassword(user); setOpen(false) }}
            >
              {resettingId === user.id ? '🔑 Cambiando...' : '🔑 Cambiar contraseña'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

const INITIAL_TEXT = { mode: 'contains', value: '' }
const INITIAL_BUILDING = { selected: [] }

function matchText(cellValue, filterState) {
  const v = (cellValue || '').toLowerCase()
  const f = (filterState.value || '').toLowerCase()
  if (!f) return true
  return filterState.mode === 'equals' ? v === f : v.includes(f)
}

export default function UsersTable({ users, onResetPassword, resettingId, onEdit }) {
  const [filters, setFilters] = useState({
    id: INITIAL_TEXT,
    name: INITIAL_TEXT,
    email: INITIAL_TEXT,
    building: INITIAL_BUILDING,
    apartment: INITIAL_TEXT,
    roles: INITIAL_TEXT,
  })

  // openFilter: { col, pos } | null
  const [openFilter, setOpenFilter] = useState(null)

  const buildings = [...new Set(users.map((u) => u.building).filter(Boolean))].sort()

  function isActive(col) {
    const f = filters[col]
    if (!f) return false
    if ('selected' in f) return f.selected.length > 0
    return (f.value || '') !== ''
  }

  const filtered = users.filter((user) => {
    const bf = filters.building
    const buildingOk = bf.selected.length === 0 || bf.selected.includes(user.building)
    return (
      matchText(user.id.toString(), filters.id) &&
      matchText(user.name, filters.name) &&
      matchText(user.email, filters.email) &&
      buildingOk &&
      matchText(user.apartment, filters.apartment) &&
      (filters.roles.value === '' || user.roles?.some((r) => matchText(r.name, filters.roles)))
    )
  })

  function handleOpen(col, e) {
    e.stopPropagation()
    if (openFilter?.col === col) {
      setOpenFilter(null)
      return
    }
    const btn = e.currentTarget
    const r = btn.getBoundingClientRect()
    const spaceBelow = window.innerHeight - r.bottom - 8
    const spaceAbove = r.top - 8
    let top, maxHeight
    if (spaceBelow >= 120 || spaceBelow >= spaceAbove) {
      top = r.bottom + 4
      maxHeight = Math.min(320, spaceBelow)
    } else {
      maxHeight = Math.min(320, spaceAbove)
      top = r.top - 4 - Math.min(maxHeight, 260)
    }
    const left = Math.min(r.left, window.innerWidth - 224)
    setOpenFilter({ col, pos: { top, left, maxHeight } })
  }

  function ColHeader({ label, column, filterType = 'text' }) {
    const active = isActive(column)
    return (
      <th style={{ whiteSpace: 'nowrap' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          {label}
          <button
            type="button"
            className={`column-filter-btn${active ? ' active' : ''}`}
            onClick={(e) => handleOpen(column, e)}
            title="Filtrar"
          >
            <FilterIcon active={active} />
          </button>
        </span>
        {openFilter?.col === column && (
          <FilterPopover
            pos={openFilter.pos}
            onClose={() => setOpenFilter(null)}
          >
            {filterType === 'building' ? (
              <BuildingFilter
                buildings={buildings}
                filterState={filters.building}
                onChange={(val) => setFilters((p) => ({ ...p, building: val }))}
              />
            ) : (
              <TextFilter
                filterState={filters[column]}
                onChange={(val) => setFilters((p) => ({ ...p, [column]: val }))}
              />
            )}
          </FilterPopover>
        )}
      </th>
    )
  }

  return (
    <div className="card">
      <div className="table-wrapper-react">
        <table>
          <thead>
            <tr>
              <th>#</th>
              {/* <ColHeader label="#" column="id" /> */}
              <ColHeader label="Nombre" column="name" />
              <ColHeader label="Email" column="email" />
              <ColHeader label="Edificio" column="building" filterType="building" />
              <ColHeader label="Depto" column="apartment" />
              <ColHeader label="Roles" column="roles" />
              <th>Admin</th>
              {(onResetPassword || onEdit) && <th>Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((user) => (
              <tr key={user.id}>
                <td className="muted">{user.id}</td>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td style={{ textAlign: 'center' }}>{user.building
                  ? <span className="billing-badge badge-partial" style={{ fontWeight: 700 }}>{user.building}</span>
                  : <span className="muted">—</span>}
                </td>
                <td>{user.apartment || <span className="muted">—</span>}</td>
                <td style={{ textAlign: 'center' }}>
                  {user.roles?.length
                    ? user.roles.map((r) => (
                        <span key={r.id} className="billing-badge badge-partial" style={{ marginRight: '3px' }}>
                          {r.name}
                        </span>
                      ))
                    : <span className="muted">—</span>
                  }
                </td>
                <td>{user.is_super_admin
                  ? <span className="billing-badge badge-paid">Sí</span>
                  : <span className="muted">No</span>}
                </td>
                {(onResetPassword || onEdit) && (
                  <td>
                    <ActionMenu user={user} onEdit={onEdit} onResetPassword={onResetPassword} resettingId={resettingId} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!users.length && <p className="muted" style={{ padding: '1rem' }}>No hay residentes para mostrar.</p>}
      {users.length > 0 && !filtered.length && <p className="muted" style={{ padding: '1rem' }}>No hay resultados que coincidan con los filtros.</p>}
    </div>
  )
}
