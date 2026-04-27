import api from './client'

// ── Auth ───────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (data) => api.post('/auth/login', data).then(r => r.data),
}

// ── Dashboard ──────────────────────────────────────────────────────────────────
export const dashboardApi = {
  get: (params) => api.get('/dashboard', { params }).then(r => r.data),
}

// ── Puntos de venta ────────────────────────────────────────────────────────────
export const pvApi = {
  listar: () => api.get('/puntos-venta').then(r => r.data),
  resumen: () => api.get('/puntos-venta/resumen').then(r => r.data),
}

// ── Productos ──────────────────────────────────────────────────────────────────
export const productosApi = {
  listar: (params) => api.get('/productos', { params }).then(r => r.data),
  obtener: (id) => api.get(`/productos/${id}`).then(r => r.data),
  crear: (data) => api.post('/productos', data).then(r => r.data),
  actualizar: (id, data) => api.patch(`/productos/${id}`, data).then(r => r.data),
  eliminar: (id) => api.delete(`/productos/${id}`),
  categorias: () => api.get('/productos/categorias').then(r => r.data),
  crearCategoria: (data) => api.post('/productos/categorias', data).then(r => r.data),
}

// ── Stock ──────────────────────────────────────────────────────────────────────
export const stockApi = {
  movimientos: (params) => api.get('/stock/movimientos', { params }).then(r => r.data),
  registrar: (data) => api.post('/stock/movimientos', data).then(r => r.data),
}

// ── Clientes ───────────────────────────────────────────────────────────────────
export const clientesApi = {
  listar: (params) => api.get('/clientes', { params }).then(r => r.data),
  obtener: (id) => api.get(`/clientes/${id}`).then(r => r.data),
  crear: (data) => api.post('/clientes', data).then(r => r.data),
  actualizar: (id, data) => api.patch(`/clientes/${id}`, data).then(r => r.data),
}

// ── Facturas ───────────────────────────────────────────────────────────────────
export const facturasApi = {
  listar: (params) => api.get('/facturas', { params }).then(r => r.data),
  obtener: (id) => api.get(`/facturas/${id}`).then(r => r.data),
  crear: (data) => api.post('/facturas', data).then(r => r.data),
  anular: (id) => api.patch(`/facturas/${id}/anular`).then(r => r.data),
}

// ── Caja ───────────────────────────────────────────────────────────────────────
export const cajaApi = {
  actual: () => api.get('/caja/actual').then(r => r.data),
  abrir: (data) => api.post('/caja/abrir', data).then(r => r.data),
  cerrar: (data) => api.patch('/caja/cerrar', data).then(r => r.data),
}
