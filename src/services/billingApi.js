import { API_BASE_URL } from '../config'
import { apiRequest } from './apiClient'

// ── Fee Configs ──────────────────────────────────────────────────────────────

export function getFeeConfigs(token, { onlyActive = false } = {}) {
  return apiRequest(`/fee-configs/?only_active=${onlyActive}`, { token })
}

export function getFeeConfigsByDepartamento(token, departamentoId) {
  return apiRequest(`/fee-configs/departamento/${departamentoId}`, { token })
}

export function createFeeConfig(token, data) {
  return apiRequest('/fee-configs/', {
    token,
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function updateFeeConfig(token, configId, data) {
  return apiRequest(`/fee-configs/${configId}`, {
    token,
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function deleteFeeConfig(token, configId) {
  return apiRequest(`/fee-configs/${configId}`, { token, method: 'DELETE' })
}

export function generateBills(token, { month, year } = {}) {
  const params = new URLSearchParams()
  if (month) params.set('month', month)
  if (year) params.set('year', year)
  return apiRequest(`/fee-configs/generate-bills?${params}`, { token, method: 'POST' })
}

// ── Bills ────────────────────────────────────────────────────────────────────

export function getBills(token, { departamentoId, status, month, year, limit } = {}) {
  const params = new URLSearchParams()
  if (departamentoId) params.set('departamento_id', departamentoId)
  if (status) params.set('status', status)
  if (month) params.set('month', month)
  if (year) params.set('year', year)
  if (limit) params.set('limit', limit)
  return apiRequest(`/bills/?${params}`, { token })
}

export function getBillsSummary(token, { month, year } = {}) {
  const params = new URLSearchParams()
  if (month) params.set('month', month)
  if (year) params.set('year', year)
  return apiRequest(`/bills/summary?${params}`, { token })
}

export function getBillDetail(token, billId) {
  return apiRequest(`/bills/${billId}`, { token })
}

export function getPendingVerification(token) {
  return apiRequest('/bills/payments/pending-verification', { token })
}

export function payBill(token, billId, { amount, notes, image_base64, source = 'manual' }) {
  return apiRequest(`/bills/${billId}/pay`, {
    token,
    method: 'POST',
    body: JSON.stringify({ amount, notes, image_base64, source }),
  })
}

export function verifyPayment(token, paymentId) {
  return apiRequest(`/bills/payments/${paymentId}/verify`, { token, method: 'POST' })
}

export function deletePayment(token, paymentId) {
  return apiRequest(`/bills/payments/${paymentId}`, { token, method: 'DELETE' })
}

/** Descarga el Excel y dispara la descarga en el navegador. */
export async function getBillsGlobalSummary(token) {
  return apiRequest('/bills/summary/global', { token })
}

export async function downloadBillsExcel(token, { month, year, status } = {}) {
  const params = new URLSearchParams()
  if (month) params.set('month', month)
  if (year) params.set('year', year)
  if (status) params.set('status', status)

  const response = await fetch(`${API_BASE_URL}/bills/report/excel?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err?.detail || `Error ${response.status}`)
  }

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const cd = response.headers.get('Content-Disposition') || ''
  const match = cd.match(/filename="([^"]+)"/)
  a.download = match ? match[1] : `reporte_cuotas.xlsx`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
