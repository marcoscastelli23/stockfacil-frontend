import { useQuery } from '@tanstack/react-query'
import { pvApi } from '../api/endpoints'
import { PageLoader, ErrorMsg } from '../components/ui'
import { formatPesos } from '../utils/format'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'

export default function Reportes() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isAdmin) navigate('/')
  }, [isAdmin])

  const { data: pvs = [], isLoading, error } = useQuery({
    queryKey: ['pv-resumen'],
    queryFn: pvApi.resumen,
    refetchInterval: 30000,
  })

  if (isLoading) return <PageLoader />
  if (error) return <div className="p-6"><ErrorMsg /></div>

  const totalGeneral = pvs.reduce((s, pv) => s + pv.ventas_hoy, 0)
  const ticketsTotal = pvs.reduce((s, pv) => s + pv.tickets_hoy, 0)
  const efectivoTotal = pvs.reduce((s, pv) => s + pv.total_efectivo, 0)
  const debitoTotal = pvs.reduce((s, pv) => s + pv.total_debito, 0)
  const creditoTotal = pvs.reduce((s, pv) => s + pv.total_credito, 0)
  const transfTotal = pvs.reduce((s, pv) => s + pv.total_transferencia, 0)
  const pvActivo = pvs.reduce((max, pv) => pv.ventas_hoy > (max?.ventas_hoy || 0) ? pv : max, null)

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-100 bg-white">
        <h1 className="font-medium text-gray-900">Reportes globales</h1>
        <p className="text-xs text-gray-400 mt-0.5">Consolidado de todos los puntos de venta</p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Metricas globales */}
        <div className="grid grid-cols-4 gap-4">
          <div className="card p-4">
            <p className="text-xs text-gray-500 mb-1">Total ventas hoy</p>
            <p className="text-2xl font-semibold text-gray-900">{formatPesos(totalGeneral)}</p>
            <p className="text-xs text-gray-400 mt-1">Todos los PV</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-gray-500 mb-1">Tickets totales</p>
            <p className="text-2xl font-semibold text-gray-900">{ticketsTotal}</p>
            <p className="text-xs text-gray-400 mt-1">Promedio: {ticketsTotal ? formatPesos(totalGeneral / ticketsTotal) : '$0'}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-gray-500 mb-1">PV mas activo</p>
            <p className="text-2xl font-semibold text-gray-900">{pvActivo?.nombre || '—'}</p>
            <p className="text-xs text-gray-400 mt-1">{pvActivo ? formatPesos(pvActivo.ventas_hoy) : ''}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-gray-500 mb-1">PVs abiertos</p>
            <p className="text-2xl font-semibold text-gray-900">{pvs.filter(p => p.caja_abierta).length} / {pvs.length}</p>
            <p className="text-xs text-gray-400 mt-1">cajas activas</p>
          </div>
        </div>

        {/* Tabla comparativa */}
        <div className="card overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h2 className="text-sm font-medium text-gray-700">Comparativo por punto de venta</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {['PV', 'Estado', 'Tickets', 'Efectivo', 'Debito', 'Credito', 'Transferencia', 'Total'].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pvs.map(pv => (
                <tr key={pv.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="px-5 py-3 font-semibold text-gray-900">{pv.nombre}</td>
                  <td className="px-5 py-3">
                    <span className={`badge ${pv.caja_abierta ? 'badge-green' : 'badge-gray'}`}>
                      {pv.caja_abierta ? 'Abierta' : 'Cerrada'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-700">{pv.tickets_hoy}</td>
                  <td className="px-5 py-3 text-gray-700">{formatPesos(pv.total_efectivo)}</td>
                  <td className="px-5 py-3 text-gray-700">{formatPesos(pv.total_debito)}</td>
                  <td className="px-5 py-3 text-gray-700">{formatPesos(pv.total_credito)}</td>
                  <td className="px-5 py-3 text-gray-700">{formatPesos(pv.total_transferencia)}</td>
                  <td className="px-5 py-3 font-semibold text-green-700">{formatPesos(pv.ventas_hoy)}</td>
                </tr>
              ))}
              {/* Fila totales */}
              <tr className="bg-gray-50 border-t border-gray-200">
                <td className="px-5 py-3 font-semibold text-gray-900" colSpan={2}>Total</td>
                <td className="px-5 py-3 font-semibold">{ticketsTotal}</td>
                <td className="px-5 py-3 font-semibold">{formatPesos(efectivoTotal)}</td>
                <td className="px-5 py-3 font-semibold">{formatPesos(debitoTotal)}</td>
                <td className="px-5 py-3 font-semibold">{formatPesos(creditoTotal)}</td>
                <td className="px-5 py-3 font-semibold">{formatPesos(transfTotal)}</td>
                <td className="px-5 py-3 font-semibold text-green-700 text-base">{formatPesos(totalGeneral)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Desglose por medio de pago */}
        <div className="card p-5 max-w-sm">
          <h2 className="text-sm font-medium text-gray-700 mb-3">Desglose global por medio de pago</h2>
          <div className="space-y-2 text-sm">
            {[
              { label: 'Efectivo', val: efectivoTotal },
              { label: 'Debito', val: debitoTotal },
              { label: 'Credito', val: creditoTotal },
              { label: 'Transferencia', val: transfTotal },
            ].map(({ label, val }) => (
              <div key={label} className="flex justify-between items-center py-1.5 border-b border-gray-50 last:border-0">
                <span className="text-gray-500">{label}</span>
                <div className="flex items-center gap-3">
                  <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-brand-600 rounded-full" style={{ width: totalGeneral ? `${(val / totalGeneral) * 100}%` : '0%' }} />
                  </div>
                  <span className="font-medium w-24 text-right">{formatPesos(val)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
