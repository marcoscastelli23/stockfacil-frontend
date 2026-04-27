import { useQuery } from '@tanstack/react-query'
import { dashboardApi, pvApi } from '../api/endpoints'
import { StatCard, PageLoader, ErrorMsg, Table } from '../components/ui'
import { formatPesos, formatFecha, estadoLabel, estadoBadge } from '../utils/format'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function PVCard({ pv }) {
  const total = pv.total_efectivo + pv.total_debito + pv.total_credito + pv.total_transferencia
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-900">{pv.nombre}</span>
          <span className={`badge ${pv.caja_abierta ? 'badge-green' : 'badge-gray'}`}>
            {pv.caja_abierta ? 'Abierta' : 'Cerrada'}
          </span>
        </div>
        <span className="text-xs text-gray-400">{pv.tickets_hoy} tickets</span>
      </div>
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">Ventas hoy</span>
          <span className="font-medium">{formatPesos(pv.ventas_hoy)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Efectivo</span>
          <span>{formatPesos(pv.total_efectivo)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Tarjetas</span>
          <span>{formatPesos(pv.total_debito + pv.total_credito)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Transferencia</span>
          <span>{formatPesos(pv.total_transferencia)}</span>
        </div>
        <div className="flex justify-between pt-1.5 border-t border-gray-100 font-medium">
          <span className="text-gray-700">Total cobrado</span>
          <span className="text-green-700">{formatPesos(total)}</span>
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { isAdmin, pvNombre } = useAuth()

  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.get,
    refetchInterval: 30000,
  })

  const { data: pvResumen } = useQuery({
    queryKey: ['pv-resumen'],
    queryFn: pvApi.resumen,
    enabled: isAdmin,
    refetchInterval: 30000,
  })

  if (isLoading) return <PageLoader />
  if (error) return <div className="p-6"><ErrorMsg /></div>

  const ventasColumns = [
    { key: 'numero', label: 'Ticket', render: r => <span className="font-mono text-xs">#{r.numero}</span> },
    { key: 'cliente', label: 'Cliente', render: r => r.cliente?.nombre || 'Consumidor final' },
    { key: 'total', label: 'Total', render: r => formatPesos(r.total) },
    { key: 'pv', label: 'PV', render: r => r.punto_venta ? (
      <span className="badge badge-blue">{r.punto_venta.nombre}</span>
    ) : '—' },
    { key: 'estado', label: 'Estado', render: r => <span className={`badge ${estadoBadge[r.estado]}`}>{estadoLabel[r.estado]}</span> },
  ]

  const stockColumns = [
    { key: 'nombre', label: 'Producto' },
    { key: 'stock_actual', label: 'Stock', render: r => (
      <span className={r.stock_actual === 0 ? 'text-red-600 font-medium' : 'text-yellow-600 font-medium'}>
        {r.stock_actual}
      </span>
    )},
    { key: 'stock_minimo', label: 'Minimo' },
  ]

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-100 bg-white flex items-center justify-between">
        <div>
          <h1 className="font-medium text-gray-900">Dashboard</h1>
          {!isAdmin && pvNombre && (
            <p className="text-xs text-gray-400 mt-0.5">{pvNombre}</p>
          )}
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/venta')}>
          + Nueva venta
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Metricas globales o del PV */}
        <div className="grid grid-cols-4 gap-4">
          <StatCard label={isAdmin ? 'Ventas totales hoy' : 'Ventas hoy'} value={formatPesos(data.ventas_hoy)} sub={`${data.tickets_hoy} tickets`} />
          <StatCard label="Ticket promedio" value={data.tickets_hoy ? formatPesos(data.ventas_hoy / data.tickets_hoy) : '$0'} />
          <StatCard label="Productos activos" value={data.productos_activos} sub={`${data.productos_stock_bajo} con stock bajo`} color={data.productos_stock_bajo > 0 ? 'text-yellow-600' : 'text-gray-900'} />
          <StatCard label={isAdmin ? 'Caja total' : 'Caja actual'} value={formatPesos(data.caja_actual)} sub="efectivo" />
        </div>

        {/* Resumen por PV solo para admin */}
        {isAdmin && pvResumen && pvResumen.length > 0 && (
          <div>
            <h2 className="text-sm font-medium text-gray-700 mb-3">Resumen por punto de venta</h2>
            <div className="grid grid-cols-3 gap-4">
              {pvResumen.map(pv => <PVCard key={pv.id} pv={pv} />)}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-6">
          <div className="card">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-medium text-gray-700">Ultimas ventas</h2>
              {isAdmin && <span className="text-xs text-gray-400">Todos los PV</span>}
            </div>
            <Table
              columns={ventasColumns}
              data={data.ultimas_ventas}
              onRowClick={r => navigate(`/facturas`)}
              emptyMessage="Sin ventas hoy"
            />
          </div>

          <div className="card">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-medium text-gray-700">Stock critico</h2>
              <span className="text-xs text-gray-400">Stock centralizado</span>
            </div>
            <Table
              columns={stockColumns}
              data={data.stock_critico}
              emptyMessage="Todo el stock esta OK"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
