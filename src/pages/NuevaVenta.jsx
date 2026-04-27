import { useState, useMemo, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { productosApi, facturasApi } from '../api/endpoints'
import { useAuth } from '../context/AuthContext'
import { formatPesos } from '../utils/format'
import { Spinner } from '../components/ui'
import { X, Plus, Minus, Check, Search } from 'lucide-react'
import toast from 'react-hot-toast'

const MEDIOS = ['efectivo', 'debito', 'credito', 'transferencia']
const MEDIO_LABEL = { efectivo: 'Efectivo', debito: 'Debito', credito: 'Credito', transferencia: 'Transf.' }
const MONTOS_RAPIDOS = [1000, 2000, 5000, 10000, 20000]
const BILLETERAS = ['Mercado Pago', 'Naranja X', 'Uala', 'Brubank', 'Banco', 'Otro']
const REDES = ['Visa', 'Mastercard', 'Cabal', 'Naranja X', 'Amex']

export default function NuevaVenta() {
  const qc = useQueryClient()
  const { pvNombre } = useAuth()
  const scanRef = useRef(null)

  const [busqueda, setBusqueda] = useState('')
  const [items, setItems] = useState([])
  const [medio, setMedio] = useState('efectivo')
  const [montoRecibido, setMontoRecibido] = useState('')
  const [red, setRed] = useState('')
  const [billetera, setBilletera] = useState('')
  const [vendido, setVendido] = useState(null)

  const { data: productos = [], isLoading } = useQuery({
    queryKey: ['productos-venta', busqueda],
    queryFn: () => productosApi.listar({ q: busqueda || undefined, solo_activos: true }),
    keepPreviousData: true,
  })

  const mutation = useMutation({
    mutationFn: facturasApi.crear,
    onSuccess: (data) => {
      setVendido(data)
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: ['productos-venta'] })
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Error al registrar la venta'),
  })

  // Focus automático al scan input
  useEffect(() => { scanRef.current?.focus() }, [vendido])

  const subtotal = useMemo(() => items.reduce((s, i) => s + i.cantidad * i.precio_unitario, 0), [items])
  const total = subtotal
  const vuelto = medio === 'efectivo' && montoRecibido ? parseFloat(montoRecibido) - total : null
  const puedeConfirmar = items.length > 0 && (medio !== 'efectivo' || (parseFloat(montoRecibido) >= total))

  const agregarProducto = (p) => {
    if (p.stock_actual === 0) { toast.error('Sin stock'); return }
    setItems(prev => {
      const idx = prev.findIndex(i => i.producto_id === p.id)
      if (idx >= 0) {
        const copia = [...prev]
        copia[idx] = { ...copia[idx], cantidad: copia[idx].cantidad + 1 }
        return copia
      }
      return [...prev, { producto_id: p.id, nombre: p.nombre, precio_unitario: p.precio_venta, cantidad: 1 }]
    })
    setBusqueda('')
    scanRef.current?.focus()
  }

  const handleScanKey = (e) => {
    if (e.key !== 'Enter') return
    const val = busqueda.trim()
    if (!val) return
    // Buscar por codigo de barras exacto primero
    const exacto = productos.find(p => p.codigo_barras === val)
    if (exacto) { agregarProducto(exacto); return }
    // Si hay un solo resultado, agregarlo
    if (productos.length === 1) { agregarProducto(productos[0]); return }
    // Si hay varios, dejar que el usuario elija
  }

  const cambiarCantidad = (idx, delta) => {
    setItems(prev => {
      const copia = [...prev]
      const nuevo = copia[idx].cantidad + delta
      if (nuevo <= 0) return copia.filter((_, i) => i !== idx)
      copia[idx] = { ...copia[idx], cantidad: nuevo }
      return copia
    })
  }

  const confirmar = () => {
    mutation.mutate({
      items: items.map(i => ({ producto_id: i.producto_id, cantidad: i.cantidad, precio_unitario: i.precio_unitario })),
      descuento: 0,
      medio_pago: medio,
      monto_recibido: medio === 'efectivo' ? parseFloat(montoRecibido) : null,
      tarjeta_red: (medio === 'debito' || medio === 'credito') ? red : null,
      transf_billetera: medio === 'transferencia' ? billetera : null,
    })
  }

  const nuevaVenta = () => {
    setItems([]); setVendido(null); setBusqueda('')
    setMedio('efectivo'); setMontoRecibido(''); setRed(''); setBilletera('')
  }

  if (vendido) return (
    <div className="flex flex-col h-full items-center justify-center">
      <div className="card p-8 text-center max-w-sm w-full">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Check className="text-green-600" size={32} />
        </div>
        <p className="text-xs text-gray-400 mb-1">Ticket #{vendido.numero} · {pvNombre}</p>
        <p className="text-3xl font-semibold text-gray-900 mb-2">{formatPesos(vendido.total)}</p>
        {vendido.vuelto > 0 && (
          <div className="bg-green-50 rounded-lg p-3 mb-4">
            <p className="text-sm text-green-700 font-medium">Vuelto: {formatPesos(vendido.vuelto)}</p>
          </div>
        )}
        <p className="text-xs text-gray-400 mb-5">{MEDIO_LABEL[vendido.medio_pago]}</p>
        <button className="btn btn-primary w-full justify-center py-3 text-base" onClick={nuevaVenta}>
          Nueva venta
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex flex-col h-full">
      {/* Topbar */}
      <div className="px-4 py-3 border-b border-gray-100 bg-white flex items-center gap-3">
        <h1 className="font-medium text-gray-900">Venta rapida</h1>
        {pvNombre && <span className="badge badge-blue">{pvNombre}</span>}
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Panel izquierdo: scan + grilla */}
        <div className="flex-1 flex flex-col overflow-hidden">

          {/* Campo de scan */}
          <div className="p-3 border-b border-gray-100 bg-white">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                ref={scanRef}
                className="input pl-9 font-mono text-sm"
                placeholder="Escanear codigo o buscar... (Enter para agregar)"
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                onKeyDown={handleScanKey}
                autoFocus
                autoComplete="off"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1.5">Escaneá el codigo de barras o presioná Enter si hay un solo resultado</p>
          </div>

          {/* Grilla de productos */}
          <div className="flex-1 overflow-y-auto p-3">
            {isLoading ? (
              <div className="flex justify-center p-8"><Spinner /></div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {productos.map(p => {
                  const enTicket = items.find(i => i.producto_id === p.id)
                  return (
                    <button
                      key={p.id}
                      onClick={() => agregarProducto(p)}
                      disabled={p.stock_actual === 0}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        enTicket
                          ? 'border-brand-600 bg-brand-50'
                          : p.stock_actual === 0
                          ? 'border-gray-100 bg-gray-50 opacity-50'
                          : 'border-gray-200 bg-white hover:border-brand-400 hover:bg-brand-50 active:scale-95'
                      }`}
                    >
                      <p className="text-xs font-medium text-gray-800 leading-tight mb-1">{p.nombre}</p>
                      <p className="text-sm font-semibold text-brand-600">{formatPesos(p.precio_venta)}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {p.stock_actual === 0 ? 'Sin stock' : `stock: ${p.stock_actual}`}
                        {enTicket && ` · x${enTicket.cantidad}`}
                      </p>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Panel derecho: ticket + cobro */}
        <div className="w-72 border-l border-gray-100 flex flex-col bg-gray-50">

          {/* Ticket */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <span className="text-sm font-medium text-gray-700">Ticket</span>
            {items.length > 0 && (
              <button onClick={() => setItems([])} className="text-xs text-gray-400 hover:text-red-500">Limpiar</button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            {items.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-8">Escaneá o tocá un producto</p>
            ) : (
              <div className="p-2 space-y-1">
                {items.map((item, idx) => (
                  <div key={idx} className="bg-white rounded-lg px-3 py-2 flex items-center gap-2 border border-gray-100">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800 truncate">{item.nombre}</p>
                      <p className="text-xs text-gray-400">{formatPesos(item.precio_unitario)}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => cambiarCantidad(idx, -1)} className="w-5 h-5 rounded border border-gray-200 flex items-center justify-center hover:bg-gray-50 text-gray-600"><Minus size={9} /></button>
                      <span className="text-xs w-4 text-center font-medium">{item.cantidad}</span>
                      <button onClick={() => cambiarCantidad(idx, 1)} className="w-5 h-5 rounded border border-gray-200 flex items-center justify-center hover:bg-gray-50 text-gray-600"><Plus size={9} /></button>
                    </div>
                    <span className="text-xs font-medium text-gray-800 w-14 text-right">{formatPesos(item.precio_unitario * item.cantidad)}</span>
                    <button onClick={() => setItems(prev => prev.filter((_, i) => i !== idx))} className="text-gray-300 hover:text-red-400"><X size={13} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Total + cobro */}
          {items.length > 0 && (
            <div className="border-t border-gray-200 p-3 space-y-3">
              <div className="flex justify-between text-base font-semibold text-gray-900">
                <span>Total</span><span>{formatPesos(total)}</span>
              </div>

              {/* Medio de pago */}
              <div className="grid grid-cols-4 gap-1">
                {MEDIOS.map(m => (
                  <button key={m} onClick={() => setMedio(m)}
                    className={`py-1.5 text-xs rounded-lg border transition-colors ${
                      medio === m ? 'border-brand-600 bg-brand-50 text-brand-600 font-medium' : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-50'
                    }`}>
                    {MEDIO_LABEL[m]}
                  </button>
                ))}
              </div>

              {/* Efectivo */}
              {medio === 'efectivo' && (
                <div className="bg-white rounded-lg p-2.5 border border-gray-100 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-400 text-sm">$</span>
                    <input type="number" className="input flex-1 text-base font-medium py-1.5" placeholder="0"
                      value={montoRecibido} onChange={e => setMontoRecibido(e.target.value)} autoFocus />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {MONTOS_RAPIDOS.map(m => (
                      <button key={m} onClick={() => setMontoRecibido(String(m))}
                        className="px-2 py-0.5 text-xs rounded border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-600">
                        ${m >= 1000 ? m/1000 + 'k' : m}
                      </button>
                    ))}
                  </div>
                  {montoRecibido && (
                    <div className={`flex justify-between text-sm font-medium pt-1 border-t border-gray-100 ${vuelto < 0 ? 'text-red-500' : 'text-green-600'}`}>
                      <span>Vuelto</span>
                      <span>{vuelto < 0 ? 'Insuficiente' : formatPesos(vuelto)}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Tarjeta */}
              {(medio === 'debito' || medio === 'credito') && (
                <div className="bg-white rounded-lg p-2.5 border border-gray-100">
                  <p className="text-xs text-gray-500 mb-1.5">Red de la tarjeta</p>
                  <div className="flex flex-wrap gap-1">
                    {REDES.map(r => (
                      <button key={r} onClick={() => setRed(r)}
                        className={`px-2 py-1 text-xs rounded border ${red === r ? 'border-brand-600 bg-brand-50 text-brand-600 font-medium' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Transferencia */}
              {medio === 'transferencia' && (
                <div className="bg-white rounded-lg p-2.5 border border-gray-100 space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {BILLETERAS.map(b => (
                      <button key={b} onClick={() => setBilletera(b)}
                        className={`px-2 py-0.5 text-xs rounded-full border ${billetera === b ? 'border-brand-600 bg-brand-50 text-brand-600 font-medium' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                        {b}
                      </button>
                    ))}
                  </div>
                  <div className="text-xs bg-blue-50 text-blue-700 rounded p-1.5">
                    Alias: <strong>stockfacil.cobros</strong>
                  </div>
                </div>
              )}

              <button
                className="btn btn-primary w-full justify-center py-3 text-base font-semibold"
                disabled={!puedeConfirmar || mutation.isPending}
                onClick={confirmar}
                style={{ background: puedeConfirmar ? '#3B6D11' : undefined, borderColor: puedeConfirmar ? '#3B6D11' : undefined }}
              >
                {mutation.isPending ? <Spinner className="w-5 h-5" /> : `Cobrar ${formatPesos(total)}`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
