import { apiFormRequest, apiRequest } from './apiClient'

export async function login(email, password) {
  const form = new FormData()
  form.append('username', email)
  form.append('password', password)
  return apiFormRequest('/auth/login', form)
}

export async function getMe(token) {
  return apiRequest('/auth/me', { token })
}

export async function getUsers(token) {
  return apiRequest('/users/', { token })
}

export async function getRoles(token) {
  return apiRequest('/roles/', { token })
}

export async function createUser(token, data) {
  return apiRequest('/users/', {
    token,
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateUser(token, userId, data) {
  return apiRequest(`/users/${userId}`, {
    token,
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deleteUser(token, userId) {
  return apiRequest(`/users/${userId}`, { token, method: 'DELETE' })
}

export async function bulkCreateUsers(token, rows) {
  return apiRequest('/users/bulk', {
    token,
    method: 'POST',
    body: JSON.stringify(rows),
  })
}

export async function resetPassword(token, userId, newPassword) {
  return apiRequest(`/users/${userId}`, {
    token,
    method: 'PATCH',
    body: JSON.stringify({ password: newPassword }),
  })
}

export async function createRole(token, data) {
  return apiRequest('/roles/', { token, method: 'POST', body: JSON.stringify(data) })
}

export async function updateRole(token, roleId, data) {
  return apiRequest(`/roles/${roleId}`, { token, method: 'PATCH', body: JSON.stringify(data) })
}

export async function deleteRole(token, roleId) {
  return apiRequest(`/roles/${roleId}`, { token, method: 'DELETE' })
}

export async function assignRoleToUser(token, userId, roleId) {
  return apiRequest(`/users/${userId}/roles/${roleId}`, { token, method: 'POST' })
}

export async function removeRoleFromUser(token, userId, roleId) {
  return apiRequest(`/users/${userId}/roles/${roleId}`, { token, method: 'DELETE' })
}

export async function getApiStatus() {
  const response = await fetch('http://localhost:8447/docs', { method: 'HEAD' })
  return response.ok
}

// ── Condominio ────────────────────────────────────────────────────────────────

export function getTorres(token) {
  return apiRequest('/condominio/torres', { token })
}

export function createTorre(token, data) {
  return apiRequest('/condominio/torres', { token, method: 'POST', body: JSON.stringify(data) })
}

export function updateTorre(token, id, data) {
  return apiRequest(`/condominio/torres/${id}`, { token, method: 'PATCH', body: JSON.stringify(data) })
}

export function deleteTorre(token, id) {
  return apiRequest(`/condominio/torres/${id}`, { token, method: 'DELETE' })
}

export function getDepartamentos(token, { torre_id } = {}) {
  const params = torre_id ? `?torre_id=${torre_id}` : ''
  return apiRequest(`/condominio/departamentos${params}`, { token })
}

export function createDepartamento(token, data) {
  return apiRequest('/condominio/departamentos', { token, method: 'POST', body: JSON.stringify(data) })
}

export function updateDepartamento(token, id, data) {
  return apiRequest(`/condominio/departamentos/${id}`, { token, method: 'PATCH', body: JSON.stringify(data) })
}

export function deleteDepartamento(token, id) {
  return apiRequest(`/condominio/departamentos/${id}`, { token, method: 'DELETE' })
}

export function setTitular(token, deptoId, userId) {
  return apiRequest(`/condominio/departamentos/${deptoId}/titular/${userId}`, { token, method: 'POST' })
}
