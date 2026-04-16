/* ═══════════════════════════════════════════════════════════════════════
   Resident Manager — Frontend App
   API: http://localhost:8447
   ═══════════════════════════════════════════════════════════════════════ */

const API = 'http://localhost:8447';

// Default roles seeded automatically on first load
const DEFAULT_ROLES = [
  { name: 'super_admin', description: 'Full access to all features' },
  { name: 'admin',       description: 'Administrative access'       },
  { name: 'client',      description: 'Standard resident access'   },
];

// ─── State ───────────────────────────────────────────────────────────────────
let token        = localStorage.getItem('rm_token') || null;
let allUsers     = [];
let allRoles     = [];
let editingUserId = null;
let deletingUserId = null;
let rolesUserId  = null;

// ─── Startup ─────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  if (token) {
    verifyAndShowDashboard();
  }
});

// ─── API helpers ─────────────────────────────────────────────────────────────
async function apiFetch(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { ...opts, headers });
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
  if (!res.ok) throw new Error(data?.detail || `Error ${res.status}`);
  return data;
}

async function apiForm(path, formData) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.detail || `Error ${res.status}`);
  return data;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  LOGIN
// ═══════════════════════════════════════════════════════════════════════════════
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn     = document.getElementById('login-btn');
  const errEl   = document.getElementById('login-error');
  const email   = document.getElementById('login-email').value.trim();
  const passw   = document.getElementById('login-password').value;

  setLoading(btn, true);
  errEl.classList.add('hidden');

  try {
    const form = new FormData();
    form.append('username', email);
    form.append('password', passw);
    const res = await apiForm('/auth/login', form);
    token = res.access_token;
    localStorage.setItem('rm_token', token);
    await verifyAndShowDashboard();
  } catch (err) {
    showEl(errEl, err.message);
  } finally {
    setLoading(btn, false);
  }
});

async function verifyAndShowDashboard() {
  try {
    const me = await apiFetch('/auth/me');
    if (!me.is_super_admin) {
      clearToken();
      showLoginError('Access denied. Only Super Admins can log in.');
      return;
    }
    document.getElementById('topbar-user').textContent = me.email;
    show('dashboard-screen');
    hide('login-screen');
    await seedDefaultRoles();
    await loadDashboard();
  } catch {
    clearToken();
  }
}

function showLoginError(msg) {
  const el = document.getElementById('login-error');
  showEl(el, msg);
}

function logout() {
  clearToken();
  allUsers = []; allRoles = [];
  hide('dashboard-screen');
  show('login-screen');
  document.getElementById('login-form').reset();
  document.getElementById('login-error').classList.add('hidden');
}

// ═══════════════════════════════════════════════════════════════════════════════
//  SEED DEFAULT ROLES
// ═══════════════════════════════════════════════════════════════════════════════
async function seedDefaultRoles() {
  try {
    const existing = await apiFetch('/roles/');
    const existingNames = existing.map(r => r.name);
    for (const role of DEFAULT_ROLES) {
      if (!existingNames.includes(role.name)) {
        await apiFetch('/roles/', { method: 'POST', body: JSON.stringify(role) });
      }
    }
  } catch { /* silently ignore – roles may already exist */ }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════
async function loadDashboard() {
  document.getElementById('table-loading').style.display = 'flex';
  document.getElementById('table-empty').classList.add('hidden');
  document.getElementById('users-tbody').innerHTML = '';

  try {
    [allUsers, allRoles] = await Promise.all([
      apiFetch('/users/'),
      apiFetch('/roles/'),
    ]);
    renderTable(allUsers);
    updateStats(allUsers);
  } catch (err) {
    console.error(err);
  } finally {
    document.getElementById('table-loading').style.display = 'none';
  }
}

function updateStats(users) {
  document.getElementById('stat-total').textContent  = users.length;
  document.getElementById('stat-admins').textContent = users.filter(u => u.is_super_admin).length;
  const debt = users.reduce((s, u) => s + (u.previous_debt || 0), 0);
  document.getElementById('stat-debt').textContent   = `$${debt.toFixed(2)}`;
}

function renderTable(users) {
  const tbody   = document.getElementById('users-tbody');
  const emptyEl = document.getElementById('table-empty');
  tbody.innerHTML = '';

  if (!users.length) {
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');

  users.forEach(u => {
    const tr = document.createElement('tr');
    const rolesBadges = u.roles.length
      ? u.roles.map(r => `<span class="badge badge-${r.name}">${formatRole(r.name)}</span>`).join('')
      : '<span class="badge badge-default">—</span>';

    tr.innerHTML = `
      <td><strong>${esc(u.name)}</strong></td>
      <td>${esc(u.email)}</td>
      <td>$${(u.quota || 0).toFixed(2)}</td>
      <td>$${(u.previous_debt || 0).toFixed(2)}</td>
      <td>${u.is_super_admin ? '<span class="badge-yes">Yes</span>' : '<span class="badge-no">No</span>'}</td>
      <td><div class="roles-cell">${rolesBadges}</div></td>
      <td>
        <div class="actions-cell">
          <button class="btn btn-icon" title="Manage Roles" onclick="openRolesModal(${u.id})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          </button>
          <button class="btn btn-icon" title="Edit" onclick="openEditModal(${u.id})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button class="btn btn-icon" title="Delete" onclick="openDeleteModal(${u.id})" style="color:#ef4444">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6"/><path d="M14 11v6"/>
              <path d="M9 6V4h6v2"/>
            </svg>
          </button>
        </div>
      </td>`;
    tbody.appendChild(tr);
  });
}

function filterTable() {
  const q = document.getElementById('search-input').value.toLowerCase();
  const filtered = allUsers.filter(u =>
    u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
  );
  renderTable(filtered);
}

// ═══════════════════════════════════════════════════════════════════════════════
//  USER MODAL — CREATE
// ═══════════════════════════════════════════════════════════════════════════════
function openCreateModal() {
  editingUserId = null;
  document.getElementById('user-modal-title').textContent = 'Add User';
  document.getElementById('user-form').reset();
  document.getElementById('uf-password').required = true;
  document.getElementById('pwd-req').style.display = 'inline';
  document.getElementById('pwd-hint').classList.add('hidden');
  document.getElementById('user-form-error').classList.add('hidden');
  document.getElementById('user-form-submit').querySelector('.btn-text').textContent = 'Create User';
  openModal('user-modal');
}

// ═══════════════════════════════════════════════════════════════════════════════
//  USER MODAL — EDIT
// ═══════════════════════════════════════════════════════════════════════════════
function openEditModal(userId) {
  const user = allUsers.find(u => u.id === userId);
  if (!user) return;
  editingUserId = userId;

  document.getElementById('user-modal-title').textContent = 'Edit User';
  document.getElementById('uf-name').value       = user.name;
  document.getElementById('uf-email').value      = user.email;
  document.getElementById('uf-quota').value      = user.quota ?? '';
  document.getElementById('uf-debt').value       = user.previous_debt ?? '';
  document.getElementById('uf-superadmin').checked = user.is_super_admin;
  document.getElementById('uf-password').value   = '';
  document.getElementById('uf-password').required = false;
  document.getElementById('pwd-req').style.display = 'none';
  document.getElementById('pwd-hint').classList.remove('hidden');
  document.getElementById('user-form-error').classList.add('hidden');
  document.getElementById('user-form-submit').querySelector('.btn-text').textContent = 'Save Changes';
  openModal('user-modal');
}

async function submitUserForm() {
  const btn    = document.getElementById('user-form-submit');
  const errEl  = document.getElementById('user-form-error');
  errEl.classList.add('hidden');

  const name      = document.getElementById('uf-name').value.trim();
  const email     = document.getElementById('uf-email').value.trim();
  const quota     = parseFloat(document.getElementById('uf-quota').value) || 0;
  const debt      = parseFloat(document.getElementById('uf-debt').value) || 0;
  const password  = document.getElementById('uf-password').value;
  const superadmin = document.getElementById('uf-superadmin').checked;

  if (!name || !email) { showEl(errEl, 'Name and email are required.'); return; }
  if (!editingUserId && !password) { showEl(errEl, 'Password is required.'); return; }

  setLoading(btn, true);
  try {
    if (editingUserId) {
      const payload = { name, email, quota, previous_debt: debt, is_super_admin: superadmin };
      if (password) payload.password = password;
      await apiFetch(`/users/${editingUserId}`, { method: 'PATCH', body: JSON.stringify(payload) });
    } else {
      await apiFetch('/users/', { method: 'POST', body: JSON.stringify({
        name, email, quota, previous_debt: debt, is_super_admin: superadmin, password
      }) });
    }
    closeModal('user-modal');
    await loadDashboard();
  } catch (err) {
    showEl(errEl, err.message);
  } finally {
    setLoading(btn, false);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  ROLES MODAL
// ═══════════════════════════════════════════════════════════════════════════════
async function openRolesModal(userId) {
  const cachedUser = allUsers.find(u => u.id === userId);
  if (!cachedUser) return;
  rolesUserId = userId;

  document.getElementById('roles-modal-username').textContent = `${cachedUser.name} · ${cachedUser.email}`;
  document.getElementById('roles-error').classList.add('hidden');

  // Show loading state
  const listEl = document.getElementById('roles-list');
  listEl.innerHTML = '<div class="roles-loading"><div class="spinner"></div></div>';
  openModal('roles-modal');

  let freshUser;
  try {
    freshUser = await apiFetch(`/users/${userId}`);
    // Update local cache too
    const idx = allUsers.findIndex(u => u.id === userId);
    if (idx !== -1) allUsers[idx] = freshUser;
  } catch (err) {
    listEl.innerHTML = '';
    showEl(document.getElementById('roles-error'), err.message);
    return;
  }

  const userRoleIds = new Set(freshUser.roles.map(r => r.id));
  listEl.innerHTML = '';

  allRoles.forEach(role => {
    const checked = userRoleIds.has(role.id);
    const item = document.createElement('div');
    item.className = 'role-item';
    item.innerHTML = `
      <div class="role-item-info">
        <span class="role-item-name badge badge-${role.name}">${formatRole(role.name)}</span>
        <span class="role-item-desc">${esc(role.description || '')}</span>
      </div>
      <label class="role-toggle">
        <input type="checkbox" data-role-id="${role.id}" ${checked ? 'checked' : ''}
               onchange="toggleRole(${role.id}, this.checked)" />
        <div class="role-toggle-track"><div class="role-toggle-thumb"></div></div>
      </label>`;
    listEl.appendChild(item);
  });
}

async function toggleRole(roleId, assign) {
  const errEl = document.getElementById('roles-error');
  errEl.classList.add('hidden');
  try {
    if (assign) {
      await apiFetch(`/users/${rolesUserId}/roles/${roleId}`, { method: 'POST' });
    } else {
      await apiFetch(`/users/${rolesUserId}/roles/${roleId}`, { method: 'DELETE' });
    }
    // Refresh local user data
    const updated = await apiFetch(`/users/${rolesUserId}`);
    const idx = allUsers.findIndex(u => u.id === rolesUserId);
    if (idx !== -1) allUsers[idx] = updated;
    renderTable(allUsers);
    updateStats(allUsers);
  } catch (err) {
    showEl(errEl, err.message);
    // revert toggle visually
    const cb = document.querySelector(`[data-role-id="${roleId}"]`);
    if (cb) cb.checked = !assign;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DELETE MODAL
// ═══════════════════════════════════════════════════════════════════════════════
function openDeleteModal(userId) {
  const user = allUsers.find(u => u.id === userId);
  if (!user) return;
  deletingUserId = userId;
  document.getElementById('delete-user-name').textContent = user.name;
  document.getElementById('delete-error').classList.add('hidden');
  openModal('delete-modal');
}

async function confirmDelete() {
  const btn   = document.getElementById('delete-confirm-btn');
  const errEl = document.getElementById('delete-error');
  errEl.classList.add('hidden');
  setLoading(btn, true);
  try {
    await apiFetch(`/users/${deletingUserId}`, { method: 'DELETE' });
    closeModal('delete-modal');
    await loadDashboard();
  } catch (err) {
    showEl(errEl, err.message);
  } finally {
    setLoading(btn, false);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  UTILS
// ═══════════════════════════════════════════════════════════════════════════════
function formatRole(name) {
  return { super_admin: 'Super Admin', admin: 'Admin', client: 'Client' }[name] ?? name;
}

function esc(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function setLoading(btn, loading) {
  btn.disabled = loading;
  btn.querySelector('.btn-text').classList.toggle('hidden', loading);
  btn.querySelector('.btn-spinner').classList.toggle('hidden', !loading);
}

function showEl(el, msg) { el.textContent = msg; el.classList.remove('hidden'); }
function show(id) { document.getElementById(id).classList.remove('hidden'); }
function hide(id) { document.getElementById(id).classList.add('hidden'); }

function openModal(id)  { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
function closeModalOnOverlay(e, id) { if (e.target === e.currentTarget) closeModal(id); }

function clearToken() { token = null; localStorage.removeItem('rm_token'); }

function togglePassword() {
  const input = document.getElementById('login-password');
  input.type = input.type === 'password' ? 'text' : 'password';
}
