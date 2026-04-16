import { apiRequest } from './apiClient'

// ── Público (sin token) ───────────────────────────────────────────────────────
export async function getPublishedAnnouncements() {
  return apiRequest('/announcements/')
}

// ── Admin (con token) ─────────────────────────────────────────────────────────
export async function getAllAnnouncements(token) {
  return apiRequest('/announcements/admin', { token })
}

export async function getAnnouncement(id) {
  return apiRequest(`/announcements/${id}`)
}

export async function createAnnouncement(token, data) {
  return apiRequest('/announcements/', {
    token,
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateAnnouncement(token, id, data) {
  return apiRequest(`/announcements/${id}`, {
    token,
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deleteAnnouncement(token, id) {
  return apiRequest(`/announcements/${id}`, { token, method: 'DELETE' })
}
