// ── Productos ──────────────────────────────────────────────────────────────────
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { productosApi, stockApi, clientesApi, facturasApi, cajaApi } from '../api/endpoints'
import { formatPesos, formatFecha, estadoLabel, estadoBadge, medioPagoLabel } from '../utils/format'
import { Table, PageLoader, ErrorMsg, Modal, StatCard, EmptyState } from '../components/ui'
import { useState } from 'react'
import { Search, Plus, ArrowUp, ArrowDown } from 'lucide-react'
import toast from 'react-hot-toast'

// ─────────────────────────────────────────────────────────────────────────────
export function Productos() {
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const [modal, setModal] = useState(null) // null | 'crear' | producto
  const [form, setForm] = useState({ nombre: '', codigo_barras: '', precio_costo: '', precio_venta: '', stock_actual: '', stock_minimo: '', categoria_id: '' })

  const { data: productos = [], isLoading } = useQuery({
    queryKey: ['productos', q],
    queryFn: () => productosApi.listar({ q: q || undefined }),
  })
  const { data: categorias = [] } = useQuery({ queryKey: ['categorias'], queryFn: productosApi.categorias })

  const crear = useMutation({
    mutationFn: productosApi.crear,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['productos'] }); setModal(null); toast.success('Producto creado') },
    onError: (e) => toast.error(e.response?.data?.detail || 'Error'),
  })
  const actualizar = useMutation({
    mutationFn: ({ id, data }) => productosApi.actualizar(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['productos'] }); setModal(null); toast.success('Producto actualizado') },
    onError: (e) => toast.error(e.response?.data?.detail || 'Error'),
  })

  const abrirEditar = (p) => {
    setForm({ nombre: p.nombre, codigo_barras: p.codigo_barras || '', precio_costo: p.precio_costo, precio_venta: p.precio_venta, stock_actual: p.stock_actual, stock_minimo: p.stock_minimo, categoria_id: p.categoria?.id || '' })
    setModal(p)
  }

  const guardar = () => {
    const data = { ...form, precio_costo: parseFloat(form.precio_costo) || 0, precio_venta: parseFloat(form.precio_venta), stock_actual: parseInt(form.stock_actual) || 0, stock_minimo: parseInt(form.stock_minimo) || 0, categoria_id: form.categoria_id || null }
    if (modal === 'crear') crear.mutate(data)
    else actualizar.mutate({ id: modal.id, data })
  }

  const cols = [
    { key: 'codigo_barras', label: 'Código', render: r => <span className="font-mono text-xs text-gray-500">{r.codigo_barras || '—'}</span> },
    { key: 'nombre', label: 'Nombre' },
    { key: 'categoria', label: 'Categoría', render: r => r.categoria?.nombre || '—' },
    { key: 'precio_costo', label: 'Costo', render: r => formatPesos(r.precio_costo) },
    { key: 'precio_venta', label: 'Venta', render: r => formatPesos(r.precio_venta) },
    { key: 'stock_actual', label: 'Stock', render: r => (
      <span className={r.stock_actual === 0 ? 'text-red-600 font-medium' : r.stock_bajo ? 'text-yellow-600 font-medium' : ''}>
        {r.stock_actual}
      </span>
    )},
    { key: 'estado', label: 'Estado', render: r => (
      r.stock_actual === 0 ? <span className="badge badge-red">Sin stock</span>
      : r.stock_bajo ? <span className="badge badge-yellow">Stock bajo</span>
      : <span className="badge badge-green">OK</span>
    )},
  ]

  const formFields = (
    <div className="space-y-3">
      <div><label className="label">Nombre *</label><input className="input" value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} /></div>
      <div><label className="label">Código de barras</label><input className="input font-mono" value={form.codigo_barras} onChange={e => setForm(f => ({ ...f, codigo_barras: e.target.value }))} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Precio costo</label><input className="input" type="number" value={form.precio_costo} onChange={e => setForm(f => ({ ...f, precio_costo: e.target.value }))} /></div>
        <div><label className="label">Precio venta *</label><input className="input" type="number" value={form.precio_venta} onChange={e => setForm(f => ({ ...f, precio_venta: e.target.value }))} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Stock actual</label><input className="input" type="number" value={form.stock_actual} onChange={e => setForm(f => ({ ...f, stock_actual: e.target.value }))} /></div>
        <div><label className="label">Stock mínimo</label><input className="input" type="number" value={form.stock_minimo} onChange={e => setForm(f => ({ ...f, stock_minimo: e.target.value }))} /></div>
      </div>
      <div>
        <label className="label">Categoría</label>
        <select className="select" value={form.categoria_id} onChange={e => setForm(f => ({ ...f, categoria_id: e.target.value }))}>
          <option value="">Sin categoría</option>
          {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button className="btn" onClick={() => setModal(null)}>Cancelar</button>
        <button className="btn btn-primary" onClick={guardar}>Guardar</button>
      </div>
    </div>
  )

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-100 bg-white flex items-center justify-between">
        <h1 className="font-medium text-gray-900">Productos</h1>
        <button className="btn btn-primary btn-sm" onClick={() => { setForm({ nombre: '', codigo_barras: '', precio_costo: '', precio_venta: '', stock_actual: '', stock_minimo: '', categoria_id: '' }); setModal('crear') }}>
          <Plus size={14} /> Nuevo producto
        </button>
      </div>
      <div className="p-6 flex flex-col gap-4 flex-1 overflow-hidden">
        <div className="relative w-80">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-8" placeholder="Buscar producto..." value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <div className="card flex-1 overflow-y-auto">
          {isLoading ? <PageLoader /> : <Table columns={cols} data={productos} onRowClick={abrirEditar} />}
        </div>
      </div>
      {modal && <Modal title={modal === 'crear' ? 'Nuevo producto' : 'Editar producto'} onClose={() => setModal(null)}>{formFields}</Modal>}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function Stock() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({ producto_id: '', tipo: 'ingreso', cantidad: '', motivo: '' })

  const { data: movimientos = [], isLoading } = useQuery({ queryKey: ['movimientos'], queryFn: () => stockApi.movimientos({ limit: 100 }) })
  const { data: productos = [] } = useQuery({ queryKey: ['productos', ''], queryFn: () => productosApi.listar() })
  const { data: criticos = [] } = useQuery({ queryKey: ['productos-criticos'], queryFn: () => productosApi.listar({ stock_bajo: true }) })

  const registrar = useMutation({
    mutationFn: stockApi.registrar,
    onSuccess: () => { qc.invalidateQueries(); setModal(null); toast.success('Movimiento registrado') },
    onError: (e) => toast.error(e.response?.data?.detail || 'Error'),
  })

  const cols = [
    { key: 'fecha', label: 'Fecha', render: r => <span className="text-xs">{formatFecha(r.fecha)}</span> },
    { key: 'producto_id', label: 'Producto', render: r => productos.find(p => p.id === r.producto_id)?.nombre || `#${r.producto_id}` },
    { key: 'tipo', label: 'Tipo', render: r => (
      <span className={`badge ${r.tipo === 'ingreso' ? 'badge-green' : r.tipo === 'egreso' ? 'badge-red' : 'badge-yellow'}`}>
        {r.tipo === 'ingreso' ? '▲' : r.tipo === 'egreso' ? '▼' : '~'} {r.tipo}
      </span>
    )},
    { key: 'cantidad', label: 'Cant.', render: r => <span className={r.cantidad < 0 ? 'text-red-600' : 'text-green-700'}>{r.cantidad > 0 ? '+' : ''}{r.cantidad}</span> },
    { key: 'stock_posterior', label: 'Stock resultante' },
    { key: 'motivo', label: 'Motivo', render: r => r.motivo || '—' },
  ]

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-100 bg-white flex items-center justify-between">
        <h1 className="font-medium text-gray-900">Stock</h1>
        <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}><Plus size={14} /> Ingreso de mercadería</button>
      </div>
      <div className="p-6 space-y-4 flex-1 overflow-y-auto">
        {criticos.length > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
            <p className="text-sm font-medium text-yellow-800 mb-2">{criticos.length} producto{criticos.length > 1 ? 's' : ''} con stock crítico</p>
            <div className="flex flex-wrap gap-2">
              {criticos.map(p => (
                <span key={p.id} className="badge badge-yellow">{p.nombre} — {p.stock_actual} u.</span>
              ))}
            </div>
          </div>
        )}
        <div className="card flex-1 overflow-y-auto">
          {isLoading ? <PageLoader /> : <Table columns={cols} data={movimientos} emptyMessage="Sin movimientos" />}
        </div>
      </div>
      {modal && (
        <Modal title="Registrar movimiento" onClose={() => setModal(null)}>
          <div className="space-y-3">
            <div><label className="label">Producto *</label>
              <select className="select" value={form.producto_id} onChange={e => setForm(f => ({ ...f, producto_id: e.target.value }))}>
                <option value="">Seleccioná un producto</option>
                {productos.map(p => <option key={p.id} value={p.id}>{p.nombre} (stock: {p.stock_actual})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Tipo</label>
                <select className="select" value={form.tipo} onChange={e => setForm(f => ({ ...f, tipo: e.target.value }))}>
                  <option value="ingreso">Ingreso</option>
                  <option value="egreso">Egreso</option>
                  <option value="ajuste">Ajuste</option>
                </select>
              </div>
              <div><label className="label">Cantidad</label>
                <input className="input" type="number" min="1" value={form.cantidad} onChange={e => setForm(f => ({ ...f, cantidad: e.target.value }))} />
              </div>
            </div>
            <div><label className="label">Motivo</label><input className="input" value={form.motivo} onChange={e => setForm(f => ({ ...f, motivo: e.target.value }))} placeholder="Ej: Compra a proveedor" /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button className="btn" onClick={() => setModal(null)}>Cancelar</button>
              <button className="btn btn-primary" onClick={() => registrar.mutate({ ...form, producto_id: parseInt(form.producto_id), cantidad: parseInt(form.cantidad) })}>Registrar</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function Clientes() {
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({ nombre: '', cuit_dni: '', telefono: '', email: '', direccion: '' })

  const { data: clientes = [], isLoading } = useQuery({ queryKey: ['clientes', q], queryFn: () => clientesApi.listar({ q: q || undefined }) })

  const crear = useMutation({ mutationFn: clientesApi.crear, onSuccess: () => { qc.invalidateQueries({ queryKey: ['clientes'] }); setModal(null); toast.success('Cliente creado') } })
  const actualizar = useMutation({ mutationFn: ({ id, data }) => clientesApi.actualizar(id, data), onSuccess: () => { qc.invalidateQueries({ queryKey: ['clientes'] }); setModal(null); toast.success('Cliente actualizado') } })

  const abrirEditar = (c) => { setForm({ nombre: c.nombre, cuit_dni: c.cuit_dni || '', telefono: c.telefono || '', email: c.email || '', direccion: c.direccion || '' }); setModal(c) }

  const guardar = () => {
    if (modal === 'crear') crear.mutate(form)
    else actualizar.mutate({ id: modal.id, data: form })
  }

  const cols = [
    { key: 'nombre', label: 'Nombre' },
    { key: 'cuit_dni', label: 'CUIT / DNI', render: r => r.cuit_dni || '—' },
    { key: 'telefono', label: 'Teléfono', render: r => r.telefono || '—' },
    { key: 'saldo', label: 'Saldo cta. cte.', render: r => (
      <span className={r.saldo_cuenta_corriente < 0 ? 'text-red-600 font-medium' : 'text-gray-700'}>
        {formatPesos(r.saldo_cuenta_corriente)}
      </span>
    )},
  ]

  const formFields = (
    <div className="space-y-3">
      <div><label className="label">Nombre *</label><input className="input" value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">CUIT / DNI</label><input className="input" value={form.cuit_dni} onChange={e => setForm(f => ({ ...f, cuit_dni: e.target.value }))} /></div>
        <div><label className="label">Teléfono</label><input className="input" value={form.telefono} onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))} /></div>
      </div>
      <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
      <div><label className="label">Dirección</label><input className="input" value={form.direccion} onChange={e => setForm(f => ({ ...f, direccion: e.target.value }))} /></div>
      <div className="flex justify-end gap-2 pt-2">
        <button className="btn" onClick={() => setModal(null)}>Cancelar</button>
        <button className="btn btn-primary" onClick={guardar}>Guardar</button>
      </div>
    </div>
  )

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-100 bg-white flex items-center justify-between">
        <h1 className="font-medium text-gray-900">Clientes</h1>
        <button className="btn btn-primary btn-sm" onClick={() => { setForm({ nombre: '', cuit_dni: '', telefono: '', email: '', direccion: '' }); setModal('crear') }}><Plus size={14} /> Nuevo cliente</button>
      </div>
      <div className="p-6 flex flex-col gap-4 flex-1 overflow-hidden">
        <div className="relative w-80"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input className="input pl-8" placeholder="Buscar cliente..." value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="card flex-1 overflow-y-auto">{isLoading ? <PageLoader /> : <Table columns={cols} data={clientes} onRowClick={abrirEditar} />}</div>
      </div>
      {modal && <Modal title={modal === 'crear' ? 'Nuevo cliente' : 'Editar cliente'} onClose={() => setModal(null)}>{formFields}</Modal>}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function Facturas() {
  const qc = useQueryClient()
  const [detalle, setDetalle] = useState(null)
  const { data: facturas = [], isLoading } = useQuery({ queryKey: ['facturas'], queryFn: () => facturasApi.listar({ limit: 100 }) })
  const { data: detalleData } = useQuery({ queryKey: ['factura', detalle], queryFn: () => facturasApi.obtener(detalle), enabled: !!detalle })

  const anular = useMutation({
    mutationFn: facturasApi.anular,
    onSuccess: () => { qc.invalidateQueries(); setDetalle(null); toast.success('Factura anulada') },
    onError: (e) => toast.error(e.response?.data?.detail || 'Error'),
  })

  const cols = [
    { key: 'numero', label: 'Ticket', render: r => <span className="font-mono text-xs">#{r.numero}</span> },
    { key: 'fecha', label: 'Fecha', render: r => <span className="text-xs">{formatFecha(r.fecha)}</span> },
    { key: 'cliente', label: 'Cliente', render: r => r.cliente?.nombre || 'Consumidor final' },
    { key: 'total', label: 'Total', render: r => formatPesos(r.total) },
    { key: 'medio_pago', label: 'Pago', render: r => medioPagoLabel[r.medio_pago] },
    { key: 'estado', label: 'Estado', render: r => <span className={`badge ${estadoBadge[r.estado]}`}>{estadoLabel[r.estado]}</span> },
  ]

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-100 bg-white">
        <h1 className="font-medium text-gray-900">Facturas</h1>
      </div>
      <div className="p-6 flex-1 overflow-hidden">
        <div className="card h-full overflow-y-auto">
          {isLoading ? <PageLoader /> : <Table columns={cols} data={facturas} onRowClick={r => setDetalle(r.id)} emptyMessage="Sin facturas" />}
        </div>
      </div>
      {detalle && detalleData && (
        <Modal title={`Factura #${detalleData.numero}`} onClose={() => setDetalle(null)} size="lg">
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div><p className="label">Fecha</p><p>{formatFecha(detalleData.fecha)}</p></div>
              <div><p className="label">Cliente</p><p>{detalleData.cliente?.nombre || 'Consumidor final'}</p></div>
              <div><p className="label">Estado</p><span className={`badge ${estadoBadge[detalleData.estado]}`}>{estadoLabel[detalleData.estado]}</span></div>
              <div><p className="label">Medio de pago</p><p>{medioPagoLabel[detalleData.medio_pago]}</p></div>
              {detalleData.tarjeta_red && <div><p className="label">Tarjeta</p><p>{detalleData.tarjeta_red} ···{detalleData.tarjeta_ultimos4}</p></div>}
              {detalleData.transf_billetera && <div><p className="label">Billetera</p><p>{detalleData.transf_billetera} — {detalleData.transf_titular}</p></div>}
            </div>
            <table className="w-full text-sm border-t border-gray-100 pt-3">
              <thead><tr>{['Producto','Cant.','P. Unit.','Subtotal'].map(h => <th key={h} className="px-3 py-2 text-left text-xs text-gray-500 font-medium">{h}</th>)}</tr></thead>
              <tbody>{detalleData.items?.map(item => (
                <tr key={item.id} className="border-t border-gray-50">
                  <td className="px-3 py-2">{item.producto?.nombre || `#${item.producto_id}`}</td>
                  <td className="px-3 py-2">{item.cantidad}</td>
                  <td className="px-3 py-2">{formatPesos(item.precio_unitario)}</td>
                  <td className="px-3 py-2 font-medium">{formatPesos(item.subtotal)}</td>
                </tr>
              ))}</tbody>
            </table>
            <div className="border-t border-gray-100 pt-3 space-y-1 text-sm">
              {detalleData.descuento > 0 && <div className="flex justify-between text-gray-500"><span>Descuento</span><span>— {formatPesos(detalleData.descuento)}</span></div>}
              <div className="flex justify-between font-semibold text-base"><span>Total</span><span>{formatPesos(detalleData.total)}</span></div>
              {detalleData.vuelto > 0 && <div className="flex justify-between text-green-600"><span>Vuelto</span><span>{formatPesos(detalleData.vuelto)}</span></div>}
            </div>
            {detalleData.estado !== 'anulada' && (
              <div className="flex justify-end pt-2">
                <button className="btn btn-danger btn-sm" onClick={() => anular.mutate(detalleData.id)}>Anular factura</button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
export function Caja() {
  const qc = useQueryClient()
  const [modalAbrir, setModalAbrir] = useState(false)
  const [modalCerrar, setModalCerrar] = useState(false)
  const [montoApertura, setMontoApertura] = useState('')
  const [montoCierre, setMontoCierre] = useState('')

  const { data: caja, isLoading, error } = useQuery({ queryKey: ['caja'], queryFn: cajaApi.actual, retry: false })
  const abrir = useMutation({ mutationFn: cajaApi.abrir, onSuccess: () => { qc.invalidateQueries({ queryKey: ['caja'] }); setModalAbrir(false); toast.success('Caja abierta') } })
  const cerrar = useMutation({ mutationFn: cajaApi.cerrar, onSuccess: () => { qc.invalidateQueries({ queryKey: ['caja'] }); setModalCerrar(false); toast.success('Caja cerrada') } })

  const noCaja = error?.response?.status === 404

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-100 bg-white flex items-center justify-between">
        <h1 className="font-medium text-gray-900">Caja</h1>
        {noCaja && <button className="btn btn-primary btn-sm" onClick={() => setModalAbrir(true)}>Abrir caja</button>}
        {caja?.abierta && <button className="btn btn-sm" onClick={() => setModalCerrar(true)}>Cerrar caja</button>}
      </div>

      <div className="p-6 space-y-6 flex-1 overflow-y-auto">
        {isLoading && <PageLoader />}
        {noCaja && (
          <div className="card p-8 text-center">
            <p className="text-gray-500 text-sm mb-3">No hay caja abierta para hoy</p>
            <button className="btn btn-primary" onClick={() => setModalAbrir(true)}>Abrir caja del día</button>
          </div>
        )}
        {caja && (
          <>
            <div className="grid grid-cols-4 gap-4">
              <StatCard label="Apertura" value={formatPesos(caja.monto_apertura)} sub={formatFecha(caja.fecha_apertura, 'HH:mm')} />
              <StatCard label="Efectivo" value={formatPesos(caja.total_efectivo)} color="text-green-700" />
              <StatCard label="Débito + Crédito" value={formatPesos(caja.total_debito + caja.total_credito)} />
              <StatCard label="Transferencias" value={formatPesos(caja.total_transferencia)} />
            </div>
            <div className="card p-5 max-w-sm">
              <p className="text-xs text-gray-500 mb-3 font-medium uppercase tracking-wide">Desglose</p>
              {[
                { label: 'Efectivo', val: caja.total_efectivo },
                { label: 'Débito', val: caja.total_debito },
                { label: 'Crédito', val: caja.total_credito },
                { label: 'Transferencia', val: caja.total_transferencia },
              ].map(({ label, val }) => (
                <div key={label} className="flex justify-between text-sm py-1.5 border-b border-gray-50 last:border-0">
                  <span className="text-gray-600">{label}</span>
                  <span className="font-medium">{formatPesos(val)}</span>
                </div>
              ))}
              <div className="flex justify-between text-sm pt-2 font-semibold">
                <span>Total cobrado</span>
                <span className="text-green-700">{formatPesos(caja.total_efectivo + caja.total_debito + caja.total_credito + caja.total_transferencia)}</span>
              </div>
            </div>
          </>
        )}
      </div>

      {modalAbrir && (
        <Modal title="Abrir caja" onClose={() => setModalAbrir(false)} size="sm">
          <div className="space-y-3">
            <div><label className="label">Monto de apertura (efectivo en caja)</label><input className="input" type="number" value={montoApertura} onChange={e => setMontoApertura(e.target.value)} placeholder="0" /></div>
            <div className="flex justify-end gap-2"><button className="btn" onClick={() => setModalAbrir(false)}>Cancelar</button><button className="btn btn-primary" onClick={() => abrir.mutate({ monto_apertura: parseFloat(montoApertura) || 0 })}>Abrir caja</button></div>
          </div>
        </Modal>
      )}
      {modalCerrar && (
        <Modal title="Cerrar caja" onClose={() => setModalCerrar(false)} size="sm">
          <div className="space-y-3">
            <p className="text-sm text-gray-500">Contá el efectivo físico en caja y registrá el monto.</p>
            <div><label className="label">Efectivo contado</label><input className="input" type="number" value={montoCierre} onChange={e => setMontoCierre(e.target.value)} placeholder="0" /></div>
            <div className="flex justify-end gap-2"><button className="btn" onClick={() => setModalCerrar(false)}>Cancelar</button><button className="btn btn-primary" onClick={() => cerrar.mutate({ monto_cierre: parseFloat(montoCierre) || 0 })}>Cerrar caja</button></div>
          </div>
        </Modal>
      )}
    </div>
  )
}
