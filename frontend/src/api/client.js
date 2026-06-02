import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

// Request interceptor
apiClient.interceptors.request.use(
  (config) => config,
  (error) => Promise.reject(error)
)

// Response interceptor — normalize errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred'
    return Promise.reject(new Error(message))
  }
)

// ── Products ──────────────────────────────────────────────────────────────────
export const productsApi = {
  getAll: () => apiClient.get('/products').then((r) => r.data),
  getById: (id) => apiClient.get(`/products/${id}`).then((r) => r.data),
  create: (data) => apiClient.post('/products', data).then((r) => r.data),
  update: (id, data) => apiClient.put(`/products/${id}`, data).then((r) => r.data),
  delete: (id) => apiClient.delete(`/products/${id}`),
}

// ── Customers ─────────────────────────────────────────────────────────────────
export const customersApi = {
  getAll: () => apiClient.get('/customers').then((r) => r.data),
  getById: (id) => apiClient.get(`/customers/${id}`).then((r) => r.data),
  create: (data) => apiClient.post('/customers', data).then((r) => r.data),
  delete: (id) => apiClient.delete(`/customers/${id}`),
}

// ── Orders ────────────────────────────────────────────────────────────────────
export const ordersApi = {
  getAll: () => apiClient.get('/orders').then((r) => r.data),
  getById: (id) => apiClient.get(`/orders/${id}`).then((r) => r.data),
  create: (data) => apiClient.post('/orders', data).then((r) => r.data),
  delete: (id) => apiClient.delete(`/orders/${id}`),
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const dashboardApi = {
  getStats: () => apiClient.get('/dashboard/stats').then((r) => r.data),
}

export default apiClient
