import { API_BASE_URL } from '../config'

function buildHeaders(token, headers = {}) {
  const finalHeaders = { ...headers }
  if (!(headers instanceof Headers) && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json'
  }
  if (token) {
    finalHeaders.Authorization = `Bearer ${token}`
  }
  return finalHeaders
}

export async function apiRequest(path, { token, method = 'GET', body, headers = {} } = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: buildHeaders(token, headers),
    body,
  })

  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await response.json() : await response.text()

  if (!response.ok) {
    const detail = typeof data === 'object' && data?.detail ? data.detail : `Error ${response.status}`
    throw new Error(detail)
  }

  return data
}

export async function apiFormRequest(path, formData) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    body: formData,
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data?.detail || `Error ${response.status}`)
  }
  return data
}
