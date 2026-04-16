import { apiRequest } from './apiClient'

export async function getNotifications(token) {
  return apiRequest('/notifications/', { token })
}

export async function getNotificationCount(token) {
  return apiRequest('/notifications/count', { token })
}

export async function resolveNotification(token, id) {
  return apiRequest(`/notifications/${id}/resolve`, { token, method: 'PATCH' })
}

export async function deleteNotification(token, id) {
  return apiRequest(`/notifications/${id}`, { token, method: 'DELETE' })
}

export async function getPublicIncidents() {
  return apiRequest('/notifications/incidents')
}

export async function createIncident(token, data) {
  return apiRequest('/notifications/incident', {
    token,
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// ── Sin autenticación (login page) ───────────────────────────────────────────

export async function changePassword(email, currentPassword, newPassword) {
  return apiRequest('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ email, current_password: currentPassword, new_password: newPassword }),
  })
}

export async function requestPasswordReset(email, message = '') {
  return apiRequest('/auth/request-password-reset', {
    method: 'POST',
    body: JSON.stringify({ email, message }),
  })
}
