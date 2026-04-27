import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

export const formatPesos = (n) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n ?? 0)

export const formatFecha = (iso, fmt = 'dd/MM/yyyy HH:mm') => {
  if (!iso) return '—'
  return format(typeof iso === 'string' ? parseISO(iso) : iso, fmt, { locale: es })
}

export const estadoLabel = {
  pagada: 'Pagada',
  pendiente: 'Pendiente',
  cuenta_corriente: 'Cuenta cte.',
  anulada: 'Anulada',
}

export const estadoBadge = {
  pagada: 'badge-green',
  pendiente: 'badge-yellow',
  cuenta_corriente: 'badge-blue',
  anulada: 'badge-gray',
}

export const medioPagoLabel = {
  efectivo: 'Efectivo',
  debito: 'Débito',
  credito: 'Crédito',
  transferencia: 'Transferencia',
}
